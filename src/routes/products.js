const express = require('express');
const { Op } = require('sequelize');
const { Product, Category, Order } = require('../models');
const router = express.Router();

router.get('/', async function(req, res) {
  try {
    let where = {};
    let order = [];

    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.iLike]: '%' + req.query.search + '%' } },
        { description: { [Op.iLike]: '%' + req.query.search + '%' } }
      ];
    }
    if (req.query.categoryId) {
      where.categoryId = req.query.categoryId;
    }
    if (req.query.sort == 'price_asc') {
      order.push(['price', 'ASC']);
    } else if (req.query.sort == 'price_desc') {
      order.push(['price', 'DESC']);
    }

    let list = await Product.findAll({ where: where, order: order, include: Category });
    let result = [];

    for (let i = 0; i < list.length; i++) {
      let p = list[i].toJSON();
      let d = new Date();
      d.setMonth(d.getMonth() - 1);
      
      let hasOrder = await Order.findOne({
        where: {
          productId: p.id,
          status: { [Op.ne]: 'cancelled' },
          createdAt: { [Op.gte]: d }
        }
      });

      if (hasOrder) {
        p.discountPercent = 0;
        p.finalPrice = p.price;
      } else {
        p.discountPercent = 25;
        p.finalPrice = Math.round(p.price * 0.75);
      }
      result.push(p);
    }
    
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async function(req, res) {
  try {
    let p = await Product.findByPk(req.params.id, { include: Category });
    if (!p) {
      res.status(404).json({ error: 'Не найден' });
      return;
    }

    let obj = p.toJSON();
    let d = new Date();
    d.setMonth(d.getMonth() - 1);
    
    let hasOrder = await Order.findOne({
      where: {
        productId: obj.id,
        status: { [Op.ne]: 'cancelled' },
        createdAt: { [Op.gte]: d }
      }
    });

    if (hasOrder) {
      obj.discountPercent = 0;
      obj.finalPrice = obj.price;
    } else {
      obj.discountPercent = 25;
      obj.finalPrice = Math.round(obj.price * 0.75);
    }

    res.json(obj);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;