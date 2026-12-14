import fs from 'node:fs';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

export default async function globalSetup() {
  const downloadDir = path.resolve(
    process.cwd(),
    'node_modules/.cache/mongodb-binaries'
  );
  process.env.MONGOMS_DOWNLOAD_DIR = downloadDir;

  const localWindowsBinary = path.join(downloadDir, 'mongod.exe');
  const binaryOptions =
    process.platform === 'win32' && fs.existsSync(localWindowsBinary)
      ? { systemBinary: localWindowsBinary }
      : { downloadDir };

  const mongoServer = await MongoMemoryServer.create({
    binary: binaryOptions,
  });

  process.env.MONGO_URI = mongoServer.getUri();
  globalThis.__MONGO_MEMORY_SERVER__ = mongoServer;
}
