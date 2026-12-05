const path = require('node:path');
const { mkdir, appendFile } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const restify = require('restify');

const HOST = '0.0.0.0';
const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.jsonl');
const ALLOWED_TOPICS = new Set(['general', 'support', 'cooperation']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const server = restify.createServer();

server.use(restify.plugins.bodyParser({ maxBodySize: 10 * 1024 }));

server.post('/api/contact', async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.send(400, { ok: false, error: 'Тіло запиту має бути JSON-об’єктом.' });
    return;
  }

  const { name, email, subject, message, topic } = body;

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof subject !== 'string' ||
    typeof message !== 'string' ||
    typeof topic !== 'string'
  ) {
    res.send(400, { ok: false, error: 'Усі поля повинні бути рядками.' });
    return;
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();
  const cleanTopic = topic.trim();

  if (!cleanName || cleanName.length > 100) {
    res.send(400, { ok: false, error: 'Вкажіть ім’я (максимум 100 символів).' });
    return;
  }

  if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
    res.send(400, { ok: false, error: 'Вкажіть коректну електронну адресу.' });
    return;
  }

  if (!cleanSubject || cleanSubject.length > 150) {
    res.send(400, { ok: false, error: 'Вкажіть тему повідомлення (максимум 150 символів).' });
    return;
  }

  if (!ALLOWED_TOPICS.has(cleanTopic)) {
    res.send(400, { ok: false, error: 'Оберіть коректну категорію зі списку.' });
    return;
  }

  if (!cleanMessage || cleanMessage.length > 2000) {
    res.send(400, { ok: false, error: 'Введіть текст повідомлення (максимум 2000 символів).' });
    return;
  }

  const record = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    name: cleanName,
    email: cleanEmail,
    subject: cleanSubject,
    topic: cleanTopic,
    message: cleanMessage,
  };

  try {
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(FEEDBACK_FILE, `${JSON.stringify(record)}\n`, 'utf-8');
    res.send(201, {
      ok: true,
      message: 'Запит збережено.',
      id: record.id,
    });
  } catch (err) {
    console.error('Помилка збереження звернення:', err);
    res.send(500, { ok: false, error: 'Внутрішня помилка сервера.' });
  }
});

server.get('/*', restify.plugins.serveStaticFiles(PUBLIC_DIR));

server.listen(PORT, HOST, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`);
});