// Maps a JVZoo Product ID (cproditem) to a catalog item id from plans.js.
// You get the Product ID from JVZoo when you create/list a product in your
// vendor dashboard — fill these in once your products exist there.
const JVZOO_PRODUCT_MAP = {
  // '123456': 'PACK_1K',
  // '123457': 'PACK_2K',
  // '123458': 'VALUE_BUNDLE',
  // '123459': 'BASIC',   // subscription plans work too — SALE handles the
  //                       // initial purchase, BILL handles each rebill
};

const mapProductToItem = (productId) => JVZOO_PRODUCT_MAP[productId] || null;

module.exports = { JVZOO_PRODUCT_MAP, mapProductToItem };
