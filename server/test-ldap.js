const ldap = require('ldapjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { LDAP_URL, LDAP_BASE_DN, LDAP_BIND_USER, LDAP_BIND_PASSWORD } = process.env;

console.log('--- LDAP Bağlantı Testi ---');
console.log('Sunucu:', LDAP_URL);
console.log('Base DN:', LDAP_BASE_DN);
console.log('Kullanıcı:', LDAP_BIND_USER);
console.log('Şifre uzunluğu:', LDAP_BIND_PASSWORD.length, 'karakter');

const client = ldap.createClient({
  url: LDAP_URL,
  connectTimeout: 10000,
  timeout: 10000
});

client.on('error', (err) => {
  console.error('Bağlantı hatası:', err.message);
  process.exit(1);
});

const bindDN = `${LDAP_BIND_USER}@csb.local`;
console.log('Bind DN:', bindDN);

client.bind(bindDN, LDAP_BIND_PASSWORD, (err) => {
  if (err) {
    console.error('\n=== BIND BAŞARISIZ ===');
    console.error('Hata mesajı:', err.message);
    console.error('Hata kodu:', err.code);
    console.error('Hata adı:', err.name);
    if (err.lde_message) console.error('LDAP detay:', err.lde_message);
    if (err.lde_dn) console.error('LDAP DN:', err.lde_dn);

    // AD hata kodlarını açıkla
    const msg = (err.message || '') + (err.lde_message || '');
    if (msg.includes('data 525')) {
      console.error('\n>>> Kullanıcı bulunamadı. Kullanıcı adı yanlış olabilir.');
    } else if (msg.includes('data 52e')) {
      console.error('\n>>> Şifre yanlış.');
    } else if (msg.includes('data 530')) {
      console.error('\n>>> Bu saatte giriş izni yok.');
    } else if (msg.includes('data 531')) {
      console.error('\n>>> Bu iş istasyonundan giriş izni yok.');
    } else if (msg.includes('data 532')) {
      console.error('\n>>> Şifrenin süresi dolmuş.');
    } else if (msg.includes('data 533')) {
      console.error('\n>>> Hesap devre dışı (disabled).');
    } else if (msg.includes('data 701')) {
      console.error('\n>>> Hesap süresi dolmuş (expired).');
    } else if (msg.includes('data 773')) {
      console.error('\n>>> Kullanıcının şifresini değiştirmesi gerekiyor (must change password).');
    } else if (msg.includes('data 775')) {
      console.error('\n>>> Hesap kilitli (locked out).');
    }

    client.unbind();
    process.exit(1);
  }

  console.log('\n=== BIND BAŞARILI ===');
  client.unbind();
});
