const ldap = require('ldapjs');
const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { LDAP_URL, LDAP_BASE_DN, LDAP_BIND_USER, LDAP_BIND_PASSWORD } = process.env;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}

async function main() {
  console.log('--- LDAP Giriş Testi ---');
  console.log('(Uygulamaya giriş simülasyonu)\n');

  while (true) {
    const username = await ask('Kullanıcı adı (çıkmak için "q"): ');
    if (username.toLowerCase() === 'q') break;

    const password = await ask('Şifre: ');

    // Adım 1: Service account ile bağlan
    const serviceClient = ldap.createClient({
      url: LDAP_URL,
      connectTimeout: 10000,
      timeout: 10000
    });

    serviceClient.on('error', (err) => {
      console.error('Bağlantı hatası:', err.message);
    });

    await new Promise((resolve) => {
      serviceClient.bind(`${LDAP_BIND_USER}@csb.local`, LDAP_BIND_PASSWORD, (err) => {
        if (err) {
          console.error('Service account bağlantı hatası:', err.message);
          resolve();
          return;
        }

        // Adım 2: Kullanıcıyı ara
        const opts = {
          filter: `(sAMAccountName=${username})`,
          scope: 'sub',
          attributes: ['dn', 'cn', 'sn', 'givenName', 'mail', 'title', 'department', 'company', 'sAMAccountName', 'displayName', 'memberOf']
        };

        serviceClient.search(LDAP_BASE_DN, opts, (err, res) => {
          if (err) {
            console.error('Arama hatası:', err.message);
            serviceClient.unbind();
            resolve();
            return;
          }

          let userDN = null;
          let userInfo = {};

          res.on('searchEntry', (entry) => {
            userDN = entry.dn.toString();
            if (entry.attributes) {
              entry.attributes.forEach(attr => {
                userInfo[attr.type] = attr.values.join(', ');
              });
            }
          });

          res.on('error', (err) => {
            console.error('Arama hatası:', err.message);
          });

          res.on('end', () => {
            serviceClient.unbind();

            if (!userDN) {
              console.log('\n❌ Kullanıcı bulunamadı.\n');
              resolve();
              return;
            }

            // Adım 3: Kullanıcının kendi şifresiyle bind dene
            const userClient = ldap.createClient({
              url: LDAP_URL,
              connectTimeout: 10000,
              timeout: 10000
            });

            userClient.on('error', () => {});

            userClient.bind(`${username}@csb.local`, password, (err) => {
              if (err) {
                console.log('\n❌ GİRİŞ BAŞARISIZ — Şifre yanlış veya hesap kilitli.');
                console.log('   Hata:', err.message);
              } else {
                console.log('\n✅ GİRİŞ BAŞARILI!');
                console.log('----------------------------------------');
                console.log('  Ad Soyad    :', userInfo.displayName || '-');
                console.log('  Kullanıcı   :', userInfo.sAMAccountName || '-');
                console.log('  E-posta     :', userInfo.mail || '-');
                console.log('  Unvan       :', userInfo.title || '-');
                console.log('  Birim       :', userInfo.department || '-');
                console.log('  Kurum       :', userInfo.company || '-');
                console.log('  DN          :', userDN);
                if (userInfo.memberOf) {
                  const groups = userInfo.memberOf.split(', CN=').map(g => {
                    const match = g.match(/^(?:CN=)?([^,]+)/);
                    return match ? match[1] : g;
                  });
                  console.log('  Gruplar     :', groups.join(', '));
                }
                console.log('----------------------------------------');
              }
              userClient.unbind();
              console.log('');
              resolve();
            });
          });
        });
      });
    });
  }

  rl.close();
  console.log('Çıkış.');
}

main();
