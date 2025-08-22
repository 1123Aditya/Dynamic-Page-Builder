export function validatePayload(fields, payload) {
  const errors = {};
  for (const f of fields) {
    const val = payload[f.field_name];
    if (f.is_required && (val === undefined || val === null || val === '')) {
      errors[f.field_name] = f.failure_message || `${f.field_label} is required`;
      continue;
    }
    if (val == null || val === '') continue;
    const rules = f.validation_rules || {};
    if (rules.min && String(val).length < rules.min) {
      errors[f.field_name] = f.failure_message || `${f.field_label} must be at least ${rules.min} chars`;
    }
    if (rules.max && String(val).length > rules.max) {
      errors[f.field_name] = f.failure_message || `${f.field_label} must be at most ${rules.max} chars`;
    }
    if (rules.regex) {
      try {
        const re = new RegExp(rules.regex);
        if (!re.test(String(val))) {
          errors[f.field_name] = f.failure_message || `${f.field_label} format is invalid`;
        }
      } catch {}
    }
    if (f.field_type === 'email') {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(String(val))) {
        errors[f.field_name] = f.failure_message || `Invalid email`;
      }
    }
  }
  return { ok: Object.keys(errors).length === 0, errors };
}
