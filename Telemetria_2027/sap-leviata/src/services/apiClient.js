async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    ...options
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Erro na requisição (${res.status}).`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  if (data === null && res.status !== 204) throw new Error('O servidor não retornou uma resposta válida.');
  return data;
}

export function apiListPinosMontagem(signal) {
  return request('/api/montagem/pinos', { signal });
}

export function apiSavePinoMontagem(draft) {
  const { id, nome, atividadeId, x, y, versao } = draft;
  const editando = versao !== undefined;
  const path = editando ? `/api/montagem/pinos/${encodeURIComponent(id)}` : '/api/montagem/pinos';
  return request(path, {
    method: editando ? 'PATCH' : 'POST',
    body: JSON.stringify(editando ? { versao, x, y } : { id, nome, atividadeId: atividadeId || undefined, x, y })
  });
}

export function apiMe() {
  return request('/api/me');
}

export function apiLogin(email, senha) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha })
  });
}

export function apiAcceptInvite(token, senha) {
  return request('/api/auth/aceitar-convite', {
    method: 'POST',
    body: JSON.stringify({ token, senha })
  });
}

export function apiLogout() {
  return request('/api/auth/logout', { method: 'POST' });
}

export function apiChangePassword(senhaAtual, novaSenha) {
  return request('/api/auth/alterar-senha', {
    method: 'POST',
    body: JSON.stringify({ senhaAtual, novaSenha })
  });
}

export function apiCreateInvite(membroId) {
  return request('/api/auth/convites', {
    method: 'POST',
    body: JSON.stringify({ membroId })
  });
}

export function apiListMembros() {
  return request('/api/membros');
}

export function apiCreateMembro(payload) {
  return request('/api/membros', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function apiUpdateMembro(id, patch) {
  return request(`/api/membros/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  });
}

export function apiDeleteMembro(id) {
  return request(`/api/membros/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function apiListAtividades() {
  return request('/api/atividades');
}

export function apiListEventosCalendario() {
  return request('/api/calendario/eventos');
}

export function apiCreateAtividade(payload) {
  return request('/api/atividades', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function apiPatchAtividade(id, patch) {
  return request(`/api/atividades/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch)
  });
}

export function apiDeleteAtividade(id) {
  return request(`/api/atividades/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function apiSaveResultado(id, payload) {
  return request(`/api/atividades/${encodeURIComponent(id)}/resultado`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function apiCicloAtividade(id, payload) {
  return request(`/api/atividades/${encodeURIComponent(id)}/ciclo`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function apiAddChecklist(atividadeId, payload) {
  return request(`/api/atividades/${encodeURIComponent(atividadeId)}/checklist`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function apiPatchChecklist(atividadeId, itemId, patch) {
  return request(
    `/api/atividades/${encodeURIComponent(atividadeId)}/checklist/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch)
    }
  );
}

export function apiDeleteChecklist(atividadeId, itemId) {
  return request(
    `/api/atividades/${encodeURIComponent(atividadeId)}/checklist/${encodeURIComponent(itemId)}`,
    { method: 'DELETE' }
  );
}

export function apiAddComentario(atividadeId, texto) {
  return request(`/api/atividades/${encodeURIComponent(atividadeId)}/comentarios`, {
    method: 'POST',
    body: JSON.stringify({ texto })
  });
}

export function apiDeleteComentario(atividadeId, comentarioId) {
  return request(
    `/api/atividades/${encodeURIComponent(atividadeId)}/comentarios/${encodeURIComponent(comentarioId)}`,
    { method: 'DELETE' }
  );
}
