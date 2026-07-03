export async function getJson(url, options = {}) {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });

  return parseJsonResponse(response, url);
}

export async function postForm(url, body, options = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      ...(options.headers || {})
    },
    body: new URLSearchParams(body)
  });

  return parseJsonResponse(response, url);
}

export async function patchJson(url, body, options = {}) {
  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {})
    },
    body: JSON.stringify(body)
  });

  return parseJsonResponse(response, url);
}

async function parseJsonResponse(response, url) {
  const text = await response.text();
  const data = text ? safeJson(text) : null;

  if (!response.ok) {
    const details = data ? JSON.stringify(data) : text;
    throw new Error(`HTTP ${response.status} for ${url}: ${details}`);
  }

  return data;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}
