import 'dotenv/config'; // lê o arquivo .env
// PERSISTÊNCIA — conexão com o MySQL da equipe
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'venda_digital',
  waitForConnections: true,
  connectionLimit: 5,
  // MySQL 8 usa caching_sha2_password: na primeira conexão depois de o
  // servidor subir, ele pede a chave RSA. Em rede local sem TLS o mysql2
  // bloqueia isso por padrão (PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED); aqui a
  // conexão é com o MySQL da própria máquina, então liberamos.
  allowPublicKeyRetrieval: true,
});
