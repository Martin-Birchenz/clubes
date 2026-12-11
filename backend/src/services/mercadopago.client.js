// Cliente mínimo de la API de Mercado Pago (sin SDK: fetch nativo).
// MP_API_BASE / MP_AUTH_BASE permiten apuntar a un simulador en los tests.
const API = () => (process.env.MP_API_BASE || "https://api.mercadopago.com").replace(/\/+$/, "");
const AUTH = () => (process.env.MP_AUTH_BASE || "https://auth.mercadopago.com").replace(/\/+$/, "");

class MercadoPagoError extends Error {
  constructor(message, status, body) {
    super(message);
    this.statusCode = 502;
    this.mpStatus = status;
    this.mpBody = body;
  }
}

async function request(method, path, { token, body, idempotencyKey } = {}) {
  const res = await fetch(`${API()}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new MercadoPagoError(
      `Mercado Pago respondió ${res.status}: ${json.message || json.error || "error"}`,
      res.status,
      json,
    );
  }
  return json;
}

const mp = {
  authorizationUrl({ clientId, redirectUri, state, codeChallenge }) {
    const q = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      platform_id: "mp",
      state,
      redirect_uri: redirectUri,
    });
    if (codeChallenge) {
      q.set("code_challenge", codeChallenge);
      q.set("code_challenge_method", "S256");
    }
    return `${AUTH()}/authorization?${q.toString()}`;
  },
  exchangeCode({ clientId, clientSecret, code, redirectUri, codeVerifier, testToken }) {
    return request("POST", "/oauth/token", {
      body: {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
        ...(testToken ? { test_token: true } : {}),
      },
    });
  },
  refreshToken({ clientId, clientSecret, refreshToken }) {
    return request("POST", "/oauth/token", {
      body: {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      },
    });
  },
  createPreference(token, preference, idempotencyKey) {
    return request("POST", "/checkout/preferences", { token, body: preference, idempotencyKey });
  },
  getPayment(token, id) {
    return request("GET", `/v1/payments/${encodeURIComponent(id)}`, { token });
  },
  searchPayments(token, externalReference) {
    const q = new URLSearchParams({ external_reference: externalReference, sort: "date_created", criteria: "desc" });
    return request("GET", `/v1/payments/search?${q.toString()}`, { token });
  },
};

module.exports = { mp, MercadoPagoError };
