import {deleteApp, initializeApp} from 'firebase/app';
import {get, getDatabase, ref, runTransaction, set} from 'firebase/database';

const databaseURL = process.env.FIREBASE_DATABASE_URL;
if (!databaseURL) throw new Error('Set FIREBASE_DATABASE_URL to an empty test database.');

const ROOT = 'minimal';
const BRANCH = 'b';
const LEAF = 'c';
const TARGET_PATH_LENGTH = 761;

function pathLength(path) {
  return Buffer.byteLength(`/${path}`, 'utf8');
}

function errorText(error) {
  return `${error.code ?? 'ERROR'}: ${error.message}`;
}

const keyPrefix = `${ROOT}/${BRANCH}/`;
const longKey = 'k'.repeat(TARGET_PATH_LENGTH - pathLength(`${keyPrefix}/${LEAF}`));
const leafPath = `${keyPrefix}${longKey}/${LEAF}`;
const app = initializeApp({databaseURL}, 'parent-write-path-repro');
const database = getDatabase(app);
const parentRef = ref(database, ROOT);

async function runCase(siblingLength) {
  const siblingKey = 'a'.repeat(siblingLength);
  await set(parentRef, null);

  // Each direct write addresses a valid real path. The longest is 761 ASCII characters.
  await set(ref(database, `${ROOT}/${siblingKey}`), 1);
  await set(ref(database, leafPath), 1);
  const identicalValue = (await get(parentRef)).val();
  const result = {
    siblingLength,
    longKeyLength: longKey.length,
    longestActualPathLength: pathLength(leafPath)
  };

  try {
    await set(parentRef, identicalValue);
    result.identicalParentSet = 'committed';
  } catch (error) {
    result.identicalParentSet = errorText(error);
  }

  try {
    const transaction = await runTransaction(
      parentRef, current => current, {applyLocally: false});
    result.noopParentTransaction = transaction.committed ? 'committed' : 'not committed';
  } catch (error) {
    result.noopParentTransaction = errorText(error);
  }

  return result;
}

try {
  console.log(JSON.stringify([await runCase(12), await runCase(13)], null, 2));
} finally {
  await set(parentRef, null);
  await deleteApp(app);
}
