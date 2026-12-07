'use strict';

// Validate the JSON Schema keywords used by HUMOR_BARRIER.
// This is an intentionally bounded validator, not a full Draft 2020-12 engine.
function validateJsonSchemaSubset(value, schema, path = '$') {
  const errors = [];
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

  if (has(schema, 'const') && !equal(value, schema.const)) {
    errors.push(path + ': must equal const ' + JSON.stringify(schema.const));
  }
  if (Array.isArray(schema.enum) && !schema.enum.some(option => equal(value, option))) {
    errors.push(path + ': value is not in enum');
  }

  if (schema.type) {
    const validType = {
      object: value !== null && typeof value === 'object' && !Array.isArray(value),
      array: Array.isArray(value),
      string: typeof value === 'string',
      boolean: typeof value === 'boolean',
      integer: Number.isInteger(value),
      number: typeof value === 'number' && Number.isFinite(value),
      null: value === null
    }[schema.type];
    if (!validType) {
      errors.push(path + ': expected type ' + schema.type);
      return errors;
    }
  }

  if (typeof value === 'string') {
    if (Number.isInteger(schema.minLength) && value.length < schema.minLength) {
      errors.push(path + ': shorter than minLength ' + schema.minLength);
    }
    if (schema.pattern && !(new RegExp(schema.pattern)).test(value)) {
      errors.push(path + ': does not match pattern ' + schema.pattern);
    }
  }

  if (Array.isArray(value)) {
    if (Number.isInteger(schema.minItems) && value.length < schema.minItems) {
      errors.push(path + ': fewer than minItems ' + schema.minItems);
    }
    if (schema.uniqueItems) {
      const seen = new Set();
      value.forEach((item, index) => {
        const key = JSON.stringify(item);
        if (seen.has(key)) errors.push(path + '[' + index + ']: duplicate array item');
        seen.add(key);
      });
    }
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateJsonSchemaSubset(item, schema.items, path + '[' + index + ']'));
      });
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || []) {
      if (!has(value, key)) errors.push(path + '.' + key + ': required property is missing');
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!has(schema.properties || {}, key)) {
          errors.push(path + '.' + key + ': additional property is not allowed');
        }
      }
    }
    for (const [key, childSchema] of Object.entries(schema.properties || {})) {
      if (has(value, key)) {
        errors.push(...validateJsonSchemaSubset(value[key], childSchema, path + '.' + key));
      }
    }
  }

  return errors;
}

module.exports = { validateJsonSchemaSubset };
