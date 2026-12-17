import fs from 'fs';

const content = fs.readFileSync('constants.ts', 'utf8');
const productMatches = [...content.matchAll(/\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*price:\s*(\d+)/g)];

if (productMatches.length === 0) {
  console.error('No products found in constants.ts');
  process.exit(1);
}

const seen = new Set<string>();
const errors: string[] = [];

for (const [, id, name, rawPrice] of productMatches) {
  if (seen.has(id)) {
    errors.push(`Duplicate product id: ${id}`);
  }
  seen.add(id);

  const price = Number(rawPrice);
  if (!Number.isFinite(price) || price <= 0) {
    errors.push(`Invalid price for ${id} (${name}): ${rawPrice}`);
  }
}

if (errors.length > 0) {
  console.error('Catalog check failed:');
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Catalog check passed: ${productMatches.length} products verified in constants.ts.`);
