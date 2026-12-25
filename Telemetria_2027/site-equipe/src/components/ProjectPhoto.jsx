import { useState } from 'react';

export function ProjectPhoto({ photo, caption = photo.caption }) {
  const [playing, setPlaying] = useState(false);

  return (
    <figure className="overflow-hidden rounded-sm bg-[#071226]">
      <img
        src={playing ? photo.animation : photo.src}
        alt={photo.alt}
        className={`aspect-video w-full ${photo.fit === 'contain' ? 'object-contain' : 'object-cover'}`}
        style={{ objectPosition: photo.position }}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/[0.08] px-5 py-3 text-[13px] text-slate-300">
        <span>{caption}</span>
        {photo.animation && (
          <button
            type="button"
            onClick={() => setPlaying((current) => !current)}
            className="inline-flex min-h-11 items-center rounded-sm border border-white/15 px-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3fb0fe]"
          >
            {playing ? 'Parar demonstração' : 'Reproduzir demonstração'}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
