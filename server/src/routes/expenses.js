import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { sendNotifications } from '../utils/push.js';

const router = express.Router();
router.use(authenticate);

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Add expense to a group
router.post('/group/:groupId', async (req, res) => {
  try {
    const group = await Group.findOne({
      _id: req.params.groupId,
      members: req.user._id,
    });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { title, amount, expenseDate, paidBy, splitType, splits, notes } = req.body;
    const totalAmount = round2(Number(amount));
    if (!title || !title.trim() || !totalAmount || totalAmount <= 0) {
      return res.status(400).json({ error: 'Valid title and amount are required' });
    }

    const dateStr =
      expenseDate && /^\d{4}-\d{2}-\d{2}$/.test(expenseDate)
        ? expenseDate
        : new Date().toISOString().slice(0, 10);

    const payerId = paidBy || String(req.user._id);
    const memberSet = new Set(group.members.map((m) => String(m)));
    if (!memberSet.has(String(payerId))) {
      return res.status(400).json({ error: 'Payer must be a group member' });
    }

    if (!Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({ error: 'At least one split participant is required' });
    }

    const normalizedSplits = splits.map((s) => ({
      user: s.user,
      amount: round2(Number(s.amount || 0)),
      percentage: round2(Number(s.percentage || 0)),
    }));

    const splitSum = round2(normalizedSplits.reduce((acc, s) => acc + s.amount, 0));
    if (Math.abs(splitSum - totalAmount) > 0.1) {
      return res.status(400).json({
        error: `Split amounts (${splitSum}) must equal total amount (${totalAmount})`,
      });
    }

    const expense = await Expense.create({
      group: group._id,
      title: title.trim(),
      amount: totalAmount,
      expenseDate: dateStr,
      paidBy: payerId,
      splitType: splitType || 'equal',
      splits: normalizedSplits,
      notes: (notes || '').trim(),
      createdBy: req.user._id,
    });

    group.updatedAt = new Date();
    await group.save();

    const payerUser = await User.findById(payerId).select('name');
    const payerName = payerUser?.name || req.user.name;

    // Notify every participant who owes money (not the payer)
    const notifications = [];
    for (const s of normalizedSplits) {
      const uid = String(s.user);
      if (uid !== String(payerId) && s.amount > 0) {
        notifications.push({
          recipient: uid,
          sender: req.user._id,
          group: group._id,
          type: 'expense_added',
          title: `Pay ${group.currency}${s.amount} in ${group.name}`,
          message: `${payerName} added "${expense.title}" (${group.currency}${totalAmount}) on ${dateStr}. Your share: ${group.currency}${s.amount}.`,
          amount: s.amount,
          link: `/groups/${group._id}`,
        });
      }
    }

    if (notifications.length > 0) {
      await sendNotifications(notifications);
    }

    const populated = await Expense.findById(expense._id)
      .populate('paidBy', 'name email avatarColor')
      .populate('splits.user', 'name email avatarColor');

    res.status(201).json({ expense: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete expense
router.delete('/:id', async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const group = await Group.findOne({ _id: expense.group, members: req.user._id });
    if (!group) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Expense.deleteOne({ _id: expense._id });
    res.json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
