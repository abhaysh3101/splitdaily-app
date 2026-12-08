import express from 'express';
import Group from '../models/Group.js';
import Settlement from '../models/Settlement.js';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { sendNotifications } from '../utils/push.js';

const router = express.Router();
router.use(authenticate);

// Record a settlement payment
router.post('/group/:groupId', async (req, res) => {
  try {
    const group = await Group.findOne({
      _id: req.params.groupId,
      members: req.user._id,
    });
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { fromUser, toUser, amount, settlementDate, note } = req.body;
    const payAmount = Math.round(Number(amount) * 100) / 100;
    if (!fromUser || !toUser || String(fromUser) === String(toUser) || !payAmount || payAmount <= 0) {
      return res.status(400).json({ error: 'Valid payer, receiver, and positive amount required' });
    }

    const dateStr =
      settlementDate && /^\d{4}-\d{2}-\d{2}$/.test(settlementDate)
        ? settlementDate
        : new Date().toISOString().slice(0, 10);

    const settlement = await Settlement.create({
      group: group._id,
      fromUser,
      toUser,
      amount: payAmount,
      settlementDate: dateStr,
      note: (note || '').trim(),
      createdBy: req.user._id,
    });

    const [fromDoc, toDoc] = await Promise.all([
      User.findById(fromUser).select('name'),
      User.findById(toUser).select('name'),
    ]);

    const notifyUser =
      String(req.user._id) === String(fromUser) ? toUser : fromUser;

    await sendNotifications([
      {
        recipient: notifyUser,
        sender: req.user._id,
        group: group._id,
        type: 'settlement',
        title: `Settlement ${group.currency}${payAmount} in ${group.name}`,
        message: `${fromDoc?.name || 'Someone'} paid ${group.currency}${payAmount} to ${toDoc?.name || 'someone'} on ${dateStr}.`,
        amount: payAmount,
        link: `/groups/${group._id}`,
      },
    ]);

    const populated = await Settlement.findById(settlement._id)
      .populate('fromUser', 'name email avatarColor')
      .populate('toUser', 'name email avatarColor');

    res.status(201).json({ settlement: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      return res.status(404).json({ error: 'Settlement not found' });
    }
    const group = await Group.findOne({ _id: settlement.group, members: req.user._id });
    if (!group) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await Settlement.deleteOne({ _id: settlement._id });
    res.json({ message: 'Settlement deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
