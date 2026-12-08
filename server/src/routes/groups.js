import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { computeGroupBalances } from '../utils/balance.js';
import { sendNotifications } from '../utils/push.js';

const router = express.Router();
router.use(authenticate);

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// Dashboard summary across all groups for logged-in user
router.get('/summary', async (req, res) => {
  try {
    const myId = String(req.user._id);
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name email avatarColor avatarUrl role')
      .sort({ updatedAt: -1 });

    const groupIds = groups.map((g) => g._id);
    const [expenses, settlements] = await Promise.all([
      Expense.find({ group: { $in: groupIds } }).sort({ expenseDate: -1, createdAt: -1 }),
      Settlement.find({ group: { $in: groupIds } }),
    ]);

    const today = todayStr();
    let totalYouOwe = 0;
    let totalOwedToYou = 0;
    let todayTotalSpent = 0;
    let todayYourShare = 0;

    const peerNet = new Map(); // peerId -> { user, amount (+ means they owe you, - means you owe them) }
    const memberMap = new Map();
    for (const g of groups) {
      for (const m of g.members) {
        memberMap.set(String(m._id), m);
      }
    }

    const groupSummaries = groups.map((g) => {
      const gId = String(g._id);
      const gExpenses = expenses.filter((e) => String(e.group) === gId);
      const gSettlements = settlements.filter((s) => String(s.group) === gId);
      const { netBalances, simplifiedDebts } = computeGroupBalances(g.members, gExpenses, gSettlements);

      const myNet = netBalances[myId] || 0;
      if (myNet < -0.01) totalYouOwe += -myNet;
      else if (myNet > 0.01) totalOwedToYou += myNet;

      for (const debt of simplifiedDebts) {
        if (debt.from === myId) {
          const prev = peerNet.get(debt.to) || { user: memberMap.get(debt.to), amount: 0 };
          prev.amount = Math.round((prev.amount - debt.amount) * 100) / 100;
          peerNet.set(debt.to, prev);
        } else if (debt.to === myId) {
          const prev = peerNet.get(debt.from) || { user: memberMap.get(debt.from), amount: 0 };
          prev.amount = Math.round((prev.amount + debt.amount) * 100) / 100;
          peerNet.set(debt.from, prev);
        }
      }

      let groupTotal = 0;
      let groupToday = 0;
      for (const e of gExpenses) {
        groupTotal += e.amount;
        if (e.expenseDate === today) {
          groupToday += e.amount;
          todayTotalSpent += e.amount;
          const mySplit = e.splits.find((s) => String(s.user) === myId);
          if (mySplit) todayYourShare += mySplit.amount;
        }
      }

      return {
        _id: g._id,
        name: g.name,
        category: g.category,
        currency: g.currency,
        memberCount: g.members.length,
        myBalance: myNet,
        totalSpent: Math.round(groupTotal * 100) / 100,
        todaySpent: Math.round(groupToday * 100) / 100,
      };
    });

    const peerBalances = Array.from(peerNet.values())
      .filter((p) => p.user && Math.abs(p.amount) > 0.01)
      .sort((a, b) => a.amount - b.amount);

    // Last 7 days daily spending + your share for charts
    const last7DaysMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      last7DaysMap.set(iso, { date: iso, label, totalSpent: 0, yourShare: 0 });
    }

    const groupCatMap = new Map(groups.map((g) => [String(g._id), g.category || 'other']));
    const categoryTotals = new Map();

    for (const e of expenses) {
      const cat = groupCatMap.get(String(e.group)) || 'other';
      const mySplit = e.splits.find((s) => String(s.user) === myId);
      const myAmt = mySplit ? mySplit.amount : 0;

      categoryTotals.set(cat, Math.round(((categoryTotals.get(cat) || 0) + e.amount) * 100) / 100);

      if (last7DaysMap.has(e.expenseDate)) {
        const entry = last7DaysMap.get(e.expenseDate);
        entry.totalSpent = Math.round((entry.totalSpent + e.amount) * 100) / 100;
        entry.yourShare = Math.round((entry.yourShare + myAmt) * 100) / 100;
      }
    }

    const dailyChart = Array.from(last7DaysMap.values());
    const categoryBreakdown = Array.from(categoryTotals.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    res.json({
      totalYouOwe: Math.round(totalYouOwe * 100) / 100,
      totalOwedToYou: Math.round(totalOwedToYou * 100) / 100,
      netBalance: Math.round((totalOwedToYou - totalYouOwe) * 100) / 100,
      todayTotalSpent: Math.round(todayTotalSpent * 100) / 100,
      todayYourShare: Math.round(todayYourShare * 100) / 100,
      todayDate: today,
      peerBalances,
      groups: groupSummaries,
      dailyChart,
      categoryBreakdown,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List all groups for logged-in user
router.get('/', async (req, res) => {
  try {
    const myId = String(req.user._id);
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name email avatarColor avatarUrl role')
      .sort({ updatedAt: -1 });

    const groupIds = groups.map((g) => g._id);
    const [expenses, settlements] = await Promise.all([
      Expense.find({ group: { $in: groupIds } }),
      Settlement.find({ group: { $in: groupIds } }),
    ]);

    const result = groups.map((g) => {
      const gId = String(g._id);
      const gExpenses = expenses.filter((e) => String(e.group) === gId);
      const gSettlements = settlements.filter((s) => String(s.group) === gId);
      const { netBalances } = computeGroupBalances(g.members, gExpenses, gSettlements);
      const totalSpent = gExpenses.reduce((sum, e) => sum + e.amount, 0);

      return {
        ...g.toObject(),
        myBalance: netBalances[myId] || 0,
        totalSpent: Math.round(totalSpent * 100) / 100,
        expenseCount: gExpenses.length,
      };
    });

    res.json({ groups: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new group
router.post('/', async (req, res) => {
  try {
    const { name, description, category, currency, memberIds } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    const uniqueMembers = new Set([String(req.user._id)]);
    if (Array.isArray(memberIds)) {
      for (const id of memberIds) {
        if (id) uniqueMembers.add(String(id));
      }
    }

    const group = await Group.create({
      name: name.trim(),
      description: (description || '').trim(),
      category: category || 'trip',
      currency: currency || '₹',
      members: Array.from(uniqueMembers),
      createdBy: req.user._id,
    });

    const populated = await group.populate('members', 'name email avatarColor');

    // Notify added members (except creator)
    const others = Array.from(uniqueMembers).filter((id) => id !== String(req.user._id));
    if (others.length > 0) {
      await sendNotifications(
        others.map((uid) => ({
          recipient: uid,
          sender: req.user._id,
          group: group._id,
          type: 'group_added',
          title: `Added to "${group.name}"`,
          message: `${req.user.name} added you to the group "${group.name}".`,
          link: `/groups/${group._id}`,
        }))
      );
    }

    res.status(201).json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single group with daily-wise expenses, settlements, and balances
router.get('/:id', async (req, res) => {
  try {
    const group = await Group.findOne({
      _id: req.params.id,
      members: req.user._id,
    }).populate('members', 'name email phone avatarColor avatarUrl role');

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const [expenses, settlements] = await Promise.all([
      Expense.find({ group: group._id })
        .populate('paidBy', 'name email avatarColor')
        .populate('splits.user', 'name email avatarColor')
        .sort({ expenseDate: -1, createdAt: -1 }),
      Settlement.find({ group: group._id })
        .populate('fromUser', 'name email avatarColor')
        .populate('toUser', 'name email avatarColor')
        .sort({ settlementDate: -1, createdAt: -1 }),
    ]);

    const { netBalances, simplifiedDebts } = computeGroupBalances(
      group.members,
      expenses,
      settlements
    );

    // Group expenses daily-wise
    const dailyMap = new Map();
    for (const exp of expenses) {
      const dateKey = exp.expenseDate;
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: dateKey,
          totalAmount: 0,
          expenses: [],
        });
      }
      const bucket = dailyMap.get(dateKey);
      bucket.totalAmount = Math.round((bucket.totalAmount + exp.amount) * 100) / 100;
      bucket.expenses.push(exp);
    }

    const dailyGroups = Array.from(dailyMap.values()).sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

    res.json({
      group,
      totalSpent: Math.round(totalSpent * 100) / 100,
      netBalances,
      simplifiedDebts,
      dailyGroups,
      settlements,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add members to a group
router.post('/:id/members', async (req, res) => {
  try {
    const { memberIds } = req.body;
    const group = await Group.findOne({ _id: req.params.id, members: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (!Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one user to add' });
    }

    const validUsers = await User.find({ _id: { $in: memberIds }, isActive: true });
    const existingSet = new Set(group.members.map((m) => String(m)));
    const newlyAdded = [];

    for (const u of validUsers) {
      const uid = String(u._id);
      if (!existingSet.has(uid)) {
        group.members.push(u._id);
        existingSet.add(uid);
        newlyAdded.push(uid);
      }
    }

    if (newlyAdded.length > 0) {
      await group.save();
      await sendNotifications(
        newlyAdded.map((uid) => ({
          recipient: uid,
          sender: req.user._id,
          group: group._id,
          type: 'group_added',
          title: `Added to "${group.name}"`,
          message: `${req.user.name} added you to "${group.name}".`,
          link: `/groups/${group._id}`,
        }))
      );
    }

    const populated = await group.populate('members', 'name email phone avatarColor');
    res.json({ group: populated, addedCount: newlyAdded.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a group
router.delete('/:id', async (req, res) => {
  try {
    const group = await Group.findOne({ _id: req.params.id, members: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }
    if (
      String(group.createdBy) !== String(req.user._id) &&
      req.user.role !== 'superadmin'
    ) {
      return res.status(403).json({ error: 'Only group creator or superadmin can delete group' });
    }

    await Promise.all([
      Expense.deleteMany({ group: group._id }),
      Settlement.deleteMany({ group: group._id }),
      Group.deleteOne({ _id: group._id }),
    ]);

    res.json({ message: 'Group deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
