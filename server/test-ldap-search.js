const ldap = require('ldapjs');
const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { LDAP_URL, LDAP_BASE_DN, LDAP_BIND_USER, LDAP_BIND_PASSWORD } = process.env;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const client = ldap.createClient({
  url: LDAP_URL,
  connectTimeout: 10000,
  timeout: 10000
});

client.on('error', (err) => {
  console.error('Bağlantı hatası:', err.message);
  process.exit(1);
});

// Service account ile bind
client.bind(`${LDAP_BIND_USER}@csb.local`, LDAP_BIND_PASSWORD, (err) => {
  if (err) {
    console.error('Bind hatası:', err.message);
    process.exit(1);
  }
  console.log('Service account ile bağlantı başarılı.\n');
  askUser();
});

function askUser() {
  rl.question('Aramak istediğiniz kullanıcı adını girin (çıkmak için "q"): ', (input) => {
    if (input.toLowerCase() === 'q') {
      client.unbind();
      rl.close();
      return;
    }

    searchUser(input, () => askUser());
  });
}

function searchUser(username, callback) {
  const opts = {
    filter: `(sAMAccountName=${username})`,
    scope: 'sub',
    attributes: [] // boş = tüm attribute'ları getir
  };

  client.search(LDAP_BASE_DN, opts, (err, res) => {
    if (err) {
      console.error('Arama hatası:', err.message);
      callback();
      return;
    }

    let found = false;

    res.on('searchEntry', (entry) => {
      found = true;
      console.log('\n========================================');
      console.log('KULLANICI BULUNDU');
      console.log('========================================');
      console.log('DN:', entry.dn.toString());
      console.log('----------------------------------------');

      if (entry.attributes) {
        entry.attributes.forEach(attr => {
          const values = attr.values.join(', ');
          console.log(`  ${attr.type}: ${values}`);
        });
      }
      console.log('========================================\n');
    });

    res.on('error', (err) => {
      console.error('Arama hatası:', err.message);
    });

    res.on('end', () => {
      if (!found) {
        console.log(`\n"${username}" kullanıcısı bulunamadı.\n`);
      }
      callback();
    });
  });
}
