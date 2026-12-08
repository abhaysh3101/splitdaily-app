const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Computes net balance per member, simplified debts ("from -> to: amount"),
 * and daily totals for a group given its expenses and settlements.
 */
export function computeGroupBalances(members, expenses, settlements) {
  const net = new Map();
  for (const m of members) {
    net.set(String(m._id), 0);
  }

  for (const exp of expenses) {
    const payerId = String(exp.paidBy?._id || exp.paidBy);
    net.set(payerId, round2((net.get(payerId) || 0) + exp.amount));

    for (const s of exp.splits) {
      const uid = String(s.user?._id || s.user);
      net.set(uid, round2((net.get(uid) || 0) - s.amount));
    }
  }

  for (const st of settlements) {
    const fromId = String(st.fromUser?._id || st.fromUser);
    const toId = String(st.toUser?._id || st.toUser);
    net.set(fromId, round2((net.get(fromId) || 0) + st.amount));
    net.set(toId, round2((net.get(toId) || 0) - st.amount));
  }

  // Build simplified debt list using greedy matching
  const debtors = [];
  const creditors = [];

  for (const [userId, balance] of net.entries()) {
    if (balance < -0.01) {
      debtors.push({ userId, amount: round2(-balance) });
    } else if (balance > 0.01) {
      creditors.push({ userId, amount: round2(balance) });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const simplifiedDebts = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const pay = round2(Math.min(d.amount, c.amount));

    if (pay > 0.01) {
      simplifiedDebts.push({
        from: d.userId,
        to: c.userId,
        amount: pay,
      });
    }

    d.amount = round2(d.amount - pay);
    c.amount = round2(c.amount - pay);

    if (d.amount <= 0.01) i++;
    if (c.amount <= 0.01) j++;
  }

  const netBalances = {};
  for (const [uid, val] of net.entries()) {
    netBalances[uid] = round2(val);
  }

  return { netBalances, simplifiedDebts };
}
