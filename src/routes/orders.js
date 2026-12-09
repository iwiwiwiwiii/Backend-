const express = require('express');
const { Op } = require('sequelize');
const { Order, Product, User, db } = require('../models');
const router = express.Router();

router.use(async function(req, res, next) {
  try {
    let id = req.header('x-user-id');
    if (!id) {
      return res.status(401).json({ error: 'Нет id' });
    }
    let u = await User.findByPk(id);
    if (!u) {
      return res.status(401).json({ error: 'Не найден' });
    }
    req.currentUser = u;
    next();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/', async function(req, res) {
  try {
    let where = {};
    if (req.currentUser.role == 'client') {
      where.userId = req.currentUser.id;
    }
    let list = await Order.findAll({ 
        where: where, 
        include: [Product, User], 
        order: [['createdAt', 'DESC']] 
    });
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async function(req, res) {
  let t = await db.transaction();
  try {
    let q = req.body.quantity;
    let pId = req.body.productId;

    if (!q || q < 1) {
      throw new Error('Некорректное количество');
    }

    let p = await Product.findByPk(pId, { transaction: t });
    if (!p) {
      throw new Error('Товар не найден');
    }
    if (p.stock < q) {
      throw new Error('Недостаточно товара на складе');
    }

    let d = new Date();
    d.setMonth(d.getMonth() - 1);
    let has = await Order.findOne({
      where: { productId: pId, status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: d } },
      transaction: t
    });

    let disc = has ? 0 : 25;
    let fin = Math.round(p.price * (1 - disc / 100));

    await p.update({ stock: p.stock - q }, { transaction: t });
    
    let order = await Order.create({
      userId: req.currentUser.id,
      productId: pId,
      quantity: q,
      totalPrice: fin * q,
      status: 'new'
    }, { transaction: t });

    await t.commit();
    res.status(201).json(order);
  } catch (e) {
    await t.rollback();
    res.status(400).json({ error: e.message });
  }
});

router.patch('/:id', async function(req, res) {
  let t = await db.transaction();
  try {
    let order = await Order.findByPk(req.params.id, { transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ error: 'Заказ не найден' });
    }

    if (req.body.status == 'cancelled' && order.status != 'cancelled') {
      let p = await Product.findByPk(order.productId, { transaction: t });
      if (p) {
        await p.update({ stock: p.stock + order.quantity }, { transaction: t });
      }
    }

    await order.update({ status: req.body.status || order.status }, { transaction: t });
    await t.commit();
    res.json(order);
  } catch (e) {
    await t.rollback();
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', async function(req, res) {
  try {
    if (req.currentUser.role != 'admin') {
      return res.status(403).json({ error: 'Доступ запрещен. Только для администратора' });
    }
    let order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    await order.destroy();
    res.json({ ok: true, message: 'Заказ удален' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;