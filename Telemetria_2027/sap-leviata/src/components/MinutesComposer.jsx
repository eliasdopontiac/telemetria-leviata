import React, { useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { getSetorById } from '../data/estruturaEquipe';
import { formatDateFull, getCurrentLocalIso } from '../lib/cn';
import { MemberSelect } from './MemberSelect';
import { Button, Card, INPUT_CLASS, LABEL_CLASS } from './Ui';

function emptyAction() {
  return { key: crypto.randomUUID(), texto: '', responsavelId: '', prazo: '' };
}

function readDraft(key, user, referenceDate) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key));
    if (saved) return saved;
  } catch {
    // A ata continua editável quando o navegador bloqueia o armazenamento.
  }
  return {
    tipo: 'reuniao_setorial', reuniaoId: '', titulo: '', data: referenceDate || getCurrentLocalIso(),
    subsetor: user.subsetor || getSetorById(user.setorId)?.subsetores[0] || '', visibilidade: 'setor', presentesIds: [user.id],
    pauta: '', discussao: '', decisoes: '', encaminhamentos: []
  };
}

export function MinutesComposer({ user, members, meetings, referenceDate, busy, onBack, onSubmit }) {
  const draftKey = `leviata_ata_rascunho_${user.id}`;
  const [form, setForm] = useState(() => readDraft(draftKey, user, referenceDate));
  const [draftStatus, setDraftStatus] = useState('');
  const [error, setError] = useState('');
  const eligible = members.filter((member) => member.ativo !== false && member.setorId === user.setorId);
  const subsetores = getSetorById(user.setorId)?.subsetores || [user.subsetor];
  const availableMeetings = meetings.filter((meeting) =>
    meeting.tipo === 'reuniao' && meeting.setorId === user.setorId && !meeting.cancelada && !meeting.ataId
  );
  const linked = availableMeetings.find((meeting) => meeting.id === form.reuniaoId);
  const ataDeCompra = form.tipo === 'compra';

  function update(patch) {
    const next = { ...form, ...patch };
    setForm(next);
    setError('');
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(next));
      if (draftStatus !== 'Rascunho salvo neste navegador') setDraftStatus('Rascunho salvo neste navegador');
    } catch {
      setDraftStatus('O navegador não salvou o rascunho. Mantenha esta página aberta até enviar a ata.');
    }
  }

  function selectMeeting(id) {
    const meeting = availableMeetings.find((item) => item.id === id);
    if (!meeting) {
      update({ reuniaoId: '' });
      return;
    }
    update({
      reuniaoId: meeting.id,
      titulo: form.titulo.trim() ? form.titulo : meeting.titulo,
      data: meeting.inicio,
      subsetor: meeting.subsetor || user.subsetor || getSetorById(user.setorId)?.subsetores[0] || '',
      visibilidade: meeting.visibilidade === 'subsetor' ? 'subsetor' : 'setor'
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const acoes = form.encaminhamentos.filter((item) => item.texto.trim() || item.responsavelId || item.prazo);
    const presentes = eligible.filter((member) => form.presentesIds.includes(member.id));
    if (!form.titulo.trim() || !presentes.length || !form.decisoes.trim() ||
      acoes.some((item) => !item.texto.trim() || !eligible.some((member) => member.id === item.responsavelId) || !item.prazo)) {
      setError('Informe o título, os presentes e o que foi decidido. Cada encaminhamento precisa de descrição, responsável e prazo.');
      return;
    }
    const success = await onSubmit({
      ...form,
      presentesIds: presentes.map((member) => member.id),
      encaminhamentos: acoes.map(({ key, ...item }) => ({ ...item, subsetor: form.subsetor }))
    });
    if (success) window.localStorage.removeItem(draftKey);
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-5xl space-y-5">
      <header>
        <Button variant="ghost" onClick={onBack} disabled={busy} className="-ml-3">
          <ArrowLeft className="size-4" /> Voltar para atas
        </Button>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Escrever ata</h1>
      </header>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Reunião e presença</h2>
        <label className="block">
          <span className={LABEL_CLASS}>Tipo de ata</span>
          <select className={INPUT_CLASS} value={ataDeCompra ? 'compra' : 'reuniao_setorial'}
            onChange={(e) => update({ tipo: e.target.value, reuniaoId: '' })}>
            <option value="reuniao_setorial">Reunião setorial</option>
            <option value="compra">Compra</option>
          </select>
        </label>
        {!ataDeCompra && <label className="block">
          <span className={LABEL_CLASS}>Reunião do calendário</span>
          <select className={INPUT_CLASS} value={form.reuniaoId} onChange={(e) => selectMeeting(e.target.value)}>
            <option value="">Sem vínculo</option>
            {form.reuniaoId && !linked && <option value={form.reuniaoId} disabled>Reunião indisponível</option>}
            {availableMeetings.map((item) => (
              <option key={item.id} value={item.id}>{formatDateFull(item.inicio)} · {item.titulo}</option>
            ))}
          </select>
        </label>}
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <label><span className={LABEL_CLASS}>Título da ata</span><input required className={INPUT_CLASS} value={form.titulo} onChange={(e) => update({ titulo: e.target.value })} placeholder="Ex.: Revisão da caixa elétrica" /></label>
          <label><span className={LABEL_CLASS}>Data da reunião</span><input type="date" required className={INPUT_CLASS} value={form.data} readOnly={Boolean(linked)} onChange={(e) => update({ data: e.target.value })} /></label>
          <label><span className={LABEL_CLASS}>Subsetor</span><select className={INPUT_CLASS} disabled={linked?.visibilidade === 'subsetor'} value={form.subsetor} onChange={(e) => update({ subsetor: e.target.value })}>
            {subsetores.map((subsetor) => <option key={subsetor} value={subsetor}>{subsetor}</option>)}
          </select></label>
          <label><span className={LABEL_CLASS}>Visibilidade</span><select className={INPUT_CLASS} disabled={linked?.visibilidade === 'subsetor'} value={form.visibilidade} onChange={(e) => update({ visibilidade: e.target.value })}>
            <option value="setor">Setor</option><option value="subsetor">Subsetor</option>
          </select></label>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">Quem participou?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {eligible.map((member) => (
              <label key={member.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <input type="checkbox" checked={form.presentesIds.includes(member.id)} onChange={(e) => update({
                  presentesIds: e.target.checked ? [...form.presentesIds, member.id] : form.presentesIds.filter((id) => id !== member.id)
                })} />
                <span>{member.nome}{linked?.participantes?.includes(member.id) && <span className="ml-2 text-xs text-slate-500">Convidado</span>}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Pauta e decisões</h2>
        <label className="block"><span className={LABEL_CLASS}>O que estava na pauta?</span><textarea rows={2} className={INPUT_CLASS} value={form.pauta} onChange={(e) => update({ pauta: e.target.value })} placeholder="Ex.: Conferir espaço para a caixa e para os cabos." /></label>
        <label className="block"><span className={LABEL_CLASS}>Anotações da discussão</span><textarea rows={4} className={INPUT_CLASS} value={form.discussao} onChange={(e) => update({ discussao: e.target.value })} placeholder="Ex.: A Elétrica pediu mais espaço junto à saída dos cabos." /></label>
        <label className="block"><span className={LABEL_CLASS}>O que ficou decidido?</span><textarea required rows={3} className={INPUT_CLASS} value={form.decisoes} onChange={(e) => update({ decisoes: e.target.value })} placeholder="Ex.: A Mecânica revisará o desenho antes de iniciar o corte." /></label>
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Encaminhamentos</h2>
          <Button size="sm" onClick={() => update({ encaminhamentos: [...form.encaminhamentos, emptyAction()] })}>
            <Plus className="size-4" /> Adicionar encaminhamento
          </Button>
        </div>
        {form.encaminhamentos.map((item, index) => {
          const change = (patch) => update({ encaminhamentos: form.encaminhamentos.map((action) => action.key === item.key ? { ...action, ...patch } : action) });
          return (
            <fieldset key={item.key} className="space-y-3 rounded-xl border border-slate-200 p-3.5">
              <legend className="px-1 text-sm font-semibold">Encaminhamento {index + 1}</legend>
              <div className="flex items-end gap-2">
                <label className="flex-1"><span className={LABEL_CLASS}>O que precisa ser feito?</span><input className={INPUT_CLASS} value={item.texto} onChange={(e) => change({ texto: e.target.value })} /></label>
                <Button variant="ghost" aria-label={`Remover encaminhamento ${index + 1}`} onClick={() => update({ encaminhamentos: form.encaminhamentos.filter((action) => action.key !== item.key) })}><Trash2 className="size-4" /></Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                <div><span className={LABEL_CLASS}>Responsável</span><MemberSelect members={eligible} value={item.responsavelId} onChange={(_, member) => change({ responsavelId: member?.id || '' })} /></div>
                <label><span className={LABEL_CLASS}>Prazo</span><input type="date" className={INPUT_CLASS} value={item.prazo} onChange={(e) => change({ prazo: e.target.value })} /></label>
              </div>
            </fieldset>
          );
        })}
      </Card>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="text-xs text-slate-600">
          {ataDeCompra && <p>O Financeiro e o Capitão recebem a ata de compra para validar.</p>}
          <p role="status">{draftStatus}</p>
          {error && <p role="alert" className="mt-1 font-semibold text-red-700">{error}</p>}
        </div>
        <Button type="submit" variant="primary" disabled={busy}>
          {ataDeCompra ? 'Enviar para validação' : 'Registrar ata'}
        </Button>
      </div>
    </form>
  );
}
