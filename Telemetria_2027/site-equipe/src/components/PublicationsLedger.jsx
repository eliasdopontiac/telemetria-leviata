import React from 'react';

/**
 * Produção científica em fundo claro (#F4F7FC), organizada por tipo:
 * Artigos em congressos, TCCs (UEA) e Iniciações Científicas (PAIC / IC).
 */
export function PublicationsLedger({ articles, theses = [], initiations }) {
  return (
    <div className="space-y-14">
      {/* Artigos publicados */}
      <div>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[#024ed7]">
            Artigos publicados em congressos e competições
          </h3>
          <span className="font-mono-tech text-[11px] text-[#64748b]">
            0{articles.length} registros
          </span>
        </div>

        <div className="overflow-hidden rounded-sm border border-[#d8e1f0] bg-white">
          {articles.map((item, idx) => (
            <article
              key={item.code}
              id={item.anchorId}
              className={`scroll-mt-28 grid gap-4 px-5 py-6 transition-colors target:bg-[#eef4ff] hover:bg-[#f8fafc] sm:px-7 md:grid-cols-12 md:gap-8 ${
                idx > 0 ? 'border-t border-[#e2e8f0]' : ''
              }`}
            >
              <div className="md:col-span-2">
                <span className="font-mono-tech text-2xl font-bold text-[#024ed7]">
                  {item.year}
                </span>
                <span className="mt-1 block font-mono-tech text-[10px] font-medium tracking-[0.12em] text-[#64748b]">
                  {item.code}
                </span>
              </div>

              <div className="md:col-span-7">
                <p className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#64748b]">
                  {item.venue}
                </p>
                <h4 className="mt-1.5 text-lg font-extrabold leading-snug tracking-[-0.02em] text-[#040b1a] md:text-xl">
                  {item.title}
                </h4>
                <p className="mt-2 text-[14px] leading-relaxed text-[#334155]">
                  {item.summary}
                </p>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#64748b]">
                  <span className="font-semibold text-[#334155]">Autores:</span> {item.authors}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2.5 md:col-span-3 md:items-end md:justify-start md:pt-5">
                {item.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-1.5 border-b-2 border-[#024ed7]/40 pb-0.5 text-[12.5px] font-bold text-[#024ed7] transition-colors hover:border-[#024ed7]"
                  >
                    <span>{link.label}</span>
                    <span className="link-arrow">↗</span>
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Trabalhos de Conclusão de Curso (TCC) */}
      {theses.length > 0 && (
        <div>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[#040b1a]">
              Trabalhos de conclusão de curso (TCC · UEA)
            </h3>
            <span className="font-mono-tech text-[11px] text-[#64748b]">
              0{theses.length} registros
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {theses.map((tcc) => (
              <article
                key={tcc.code}
                id={tcc.anchorId}
                className="scroll-mt-28 flex flex-col justify-between overflow-hidden rounded-sm border border-[#d8e1f0] bg-white p-6 transition-colors target:border-[#024ed7] target:bg-[#eef4ff]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-bold text-[#024ed7]">
                      {tcc.year} · {tcc.course}
                    </span>
                    <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#64748b]">
                      {tcc.code}
                    </span>
                  </div>
                  <h4 className="mt-3 text-[17px] font-extrabold leading-snug tracking-[-0.015em] text-[#040b1a]">
                    {tcc.title}
                  </h4>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#1e293b]">
                    <span className="font-semibold">Autor:</span> {tcc.author}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#475569]">
                    {tcc.advisors}
                  </p>
                  <p className="mt-2.5 text-[12px] leading-relaxed text-[#64748b]">
                    {tcc.detail}
                  </p>
                </div>

                {tcc.statusText && (
                  <p className="mt-3 font-mono-tech text-[10.5px] text-[#64748b]">
                    {tcc.statusText}
                  </p>
                )}

                {tcc.links && tcc.links.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                    {tcc.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-center gap-1.5 border-b-2 border-[#024ed7]/40 pb-0.5 text-[12px] font-bold text-[#024ed7] transition-colors hover:border-[#024ed7]"
                      >
                        <span>{link.label}</span>
                        <span className="link-arrow">↗</span>
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Iniciação científica (PAIC / IC) */}
      <div>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c94d00]">
            Iniciações científicas (PAIC / IC) registradas no Lattes
          </h3>
          <span className="font-mono-tech text-[11px] text-[#64748b]">
            0{initiations.length} registros
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {initiations.map((ic) => (
            <article
              key={ic.code}
              id={ic.anchorId}
              className="scroll-mt-28 flex flex-col justify-between overflow-hidden rounded-sm border border-[#d8e1f0] bg-white p-6 transition-colors target:border-[#c94d00] target:bg-[#fff7f0]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[11px] font-bold text-[#c94d00]">
                    {ic.year}
                  </span>
                  <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#64748b]">
                    {ic.code}
                  </span>
                </div>
                <h4 className="mt-3 text-[16.5px] font-extrabold leading-snug tracking-[-0.015em] text-[#040b1a]">
                  {ic.title}
                </h4>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#334155]">
                  {ic.detail}
                </p>
              </div>

              <div className="mt-5">
                <a
                  href={ic.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 border-b-2 border-[#c94d00]/40 pb-0.5 text-[12px] font-bold text-[#c94d00] transition-colors hover:border-[#c94d00]"
                >
                  <span>{ic.linkLabel}</span>
                  <span className="link-arrow">↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-5 font-mono-tech text-[11px] leading-relaxed text-[#64748b]">
          Nota: registros confirmados em acesso aberto até o momento. Novos artigos e relatórios podem ser enviados pela equipe para atualização.
        </p>
      </div>
    </div>
  );
}
