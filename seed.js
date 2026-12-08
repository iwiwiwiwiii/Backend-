const { Category, User, Product, Order, db } = require('./src/models');
const mock = require('./mockData.json').variantA;

async function start() {
  try {
    await db.sync({ force: true });
    
    let cats = mock.categories;
    for (let i = 0; i < cats.length; i++) {
      await Category.create({ id: cats[i].id, name: cats[i].name });
    }

    let users = mock.users;
    for (let i = 0; i < users.length; i++) {
      await User.create({ id: users[i].id, login: users[i].login, fullName: users[i].full_name, role: users[i].role_code });
    }

    let prods = mock.products;
    for (let i = 0; i < prods.length; i++) {
      let total = 0;
      for (let j = 0; j < prods[i].variants.length; j++) {
        total += prods[i].variants[j].quantity;
      }
      await Product.create({
        id: prods[i].id,
        name: prods[i].name,
        description: prods[i].description,
        price: prods[i].base_price,
        stock: total,
        image: prods[i].image,
        categoryId: prods[i].category_id
      });
    }

    let orders = mock.orders;
    let orderId = 1;
    for (let i = 0; i < orders.length; i++) {
      let items = orders[i].items;
      for (let j = 0; j < items.length; j++) {
        await Order.create({
          id: orderId,
          userId: orders[i].user_id,
          productId: items[j].product_id,
          quantity: items[j].quantity,
          totalPrice: items[j].quantity * items[j].unit_price,
          status: 'completed',
          createdAt: new Date(orders[i].order_date)
        });
        orderId++;
      }
    }

    console.log('База заполнена');
    process.exit(0);
  } catch (e) {
    console.log(e);
    process.exit(1);
  }
}

start();