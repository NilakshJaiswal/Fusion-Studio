const crypto = require('crypto');

/**
 * Verifies a JVZIPN payload against JVZoo's documented algorithm:
 *   1. Exclude cverify itself from the field set
 *   2. Sort remaining field NAMES alphabetically
 *   3. Concatenate each field's VALUE, each followed by "|"
 *   4. Append the vendor's Secret Key
 *   5. SHA-1 hash the result
 *   6. Take the first 8 hex characters, uppercased
 * That must exactly match the incoming cverify value.
 */
const verifyJvzooIpn = (body, secretKey) => {
  if (!body || !body.cverify) return false;

  const fields = Object.keys(body)
    .filter((k) => k !== 'cverify')
    .sort();

  const pop = fields.map((k) => body[k]).join('|') + '|' + secretKey;

  const hash = crypto.createHash('sha1').update(pop, 'utf8').digest('hex');
  const calculated = hash.substring(0, 8).toUpperCase();

  return calculated === String(body.cverify).toUpperCase();
};

module.exports = { verifyJvzooIpn };
