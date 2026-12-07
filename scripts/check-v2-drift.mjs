import { readFileSync } from 'node:fs';
import { V2_OPERATIONS } from '../nodes/Zernio/v2/operations.ts';

const SPEC_URL = process.env.ZERNIO_OPENAPI_V2 || 'https://zernio.com/openapi-v2.json';
const PAGING_PARAMETERS = new Set(['limit', 'cursor']);

async function loadSpec(source) {
  if (!/^https?:\/\//.test(source)) return JSON.parse(readFileSync(source, 'utf8'));
  const response = await fetch(source);
  if (!response.ok) throw new Error(`Failed to fetch ${source}: ${response.status}`);
  return response.json();
}

function resolve(spec, node) {
  let current = node;
  for (let guard = 0; current?.$ref && guard < 20; guard++) {
    current = current.$ref.slice(2).split('/').reduce((n, key) => n?.[key], spec);
  }
  return current ?? {};
}

function bodyShape(spec, operation) {
  const schema = resolve(spec, operation.requestBody?.content?.['application/json']?.schema);
  const parts = [schema, ...(schema.allOf ?? []).map((s) => resolve(spec, s))];
  const variants = [...(schema.oneOf ?? []), ...(schema.anyOf ?? [])].map((s) => resolve(spec, s));
  const properties = new Set([...parts, ...variants].flatMap((s) => Object.keys(s.properties ?? {})));
  const required = new Set(parts.flatMap((s) => s.required ?? []));
  return { properties, required };
}

function driftOf(spec, op) {
  const label = `${op.resource}.${op.value} (${op.method} ${op.path})`;
  const specOperation = spec.paths?.[op.path]?.[op.method.toLowerCase()];
  if (!specOperation) return [`${label}: the operation is gone from the spec`];

  const problems = [];
  const parameters = (specOperation.parameters ?? []).map((p) => resolve(spec, p));
  const parameterIn = new Map(parameters.map((p) => [`${p.in}:${p.name}`, p]));
  const body = bodyShape(spec, specOperation);
  const sent = new Set(op.fields.map((f) => `${f.in}:${f.name}`));

  for (const field of op.fields) {
    const known = field.in === 'body' ? body.properties.has(field.name) : parameterIn.has(`${field.in}:${field.name}`);
    if (!known) problems.push(`${label}: the node sends ${field.in} field "${field.name}", which the spec no longer has`);
  }
  for (const parameter of parameters) {
    if (!parameter.required || PAGING_PARAMETERS.has(parameter.name) || parameter.in === 'header') continue;
    if (!sent.has(`${parameter.in}:${parameter.name}`)) problems.push(`${label}: the spec requires ${parameter.in} field "${parameter.name}", which the node never sends`);
  }
  for (const name of body.required) {
    if (!sent.has(`body:${name}`)) problems.push(`${label}: the spec requires body field "${name}", which the node never sends`);
  }
  return problems;
}

const spec = await loadSpec(SPEC_URL);
const drift = V2_OPERATIONS.flatMap((op) => driftOf(spec, op));
if (drift.length) {
  console.log(`::error::${drift.length} difference(s) between the v2 node and the live API v2 spec`);
  for (const line of drift) console.log(`- ${line}`);
  process.exit(1);
}
console.log(`The ${V2_OPERATIONS.length} v2 node operations match the live spec (${spec.info?.version ?? 'unknown version'}).`);
