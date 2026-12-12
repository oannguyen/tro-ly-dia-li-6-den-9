import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';

if (!process.env.OPENAI_API_KEY) {
  console.error('Thieu OPENAI_API_KEY. Hay tao file .env tu .env.example va dien API key.');
  process.exit(1);
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const root = path.resolve('knowledge');
const grades = [
  { grade: '6', file: 'Dia-6.docx' },
  { grade: '7', file: 'Dia-7.docx' },
  { grade: '8', file: 'Dia-8.docx' },
  { grade: '9', file: 'Dia-9.docx' },
];

for (const item of grades) {
  const filePath = path.join(root, item.file);
  if (!fs.existsSync(filePath)) {
    console.error(`Khong tim thay ${filePath}`);
    process.exit(1);
  }
  console.log(`\nDang tao kho kien thuc lop ${item.grade}...`);
  const store = await client.vectorStores.create({ name: `On tap Dia li lop ${item.grade}` });
  const indexed = await client.vectorStores.files.uploadAndPoll(
    store.id,
    fs.createReadStream(filePath)
  );
  if (indexed.status !== 'completed') {
    throw new Error(`Khong the index ${item.file}: ${indexed.status}`);
  }
  console.log(`VECTOR_STORE_GRADE_${item.grade}=${store.id}`);
}
console.log('\nHoan tat. Hay sao chep 4 dong VECTOR_STORE vao bien moi truong cua Render.');
