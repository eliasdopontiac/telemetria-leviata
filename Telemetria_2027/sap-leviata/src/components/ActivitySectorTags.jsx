import { Link2 } from 'lucide-react';
import { getSetorById } from '../data/estruturaEquipe';
import { Badge } from './Ui';

const SECTOR_TAGS = {
  eletrica: { label: 'Elétrica', tone: 'royal' },
  'mecanica-naval': { label: 'Mecânica Naval', tone: 'violet' }
};

export function ActivitySectorTags({ activity }) {
  const owner = SECTOR_TAGS[activity.setorId];
  const shared = [...new Set(activity.setoresCompartilhados || [])].filter(
    (id) => id !== activity.setorId
  );

  if (!owner && shared.length === 0) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {owner && <Badge tone={owner.tone}>{owner.label}</Badge>}
      {shared.map((id) => {
        const sector = SECTOR_TAGS[id];
        const label = sector?.label || getSetorById(id)?.nome || id;
        return (
          <span key={id} className="relative inline-flex" title={`Compartilhada com ${label}`}>
            <Badge tone={sector?.tone || 'royal'}>
              <Link2 aria-hidden="true" className="h-3 w-3" />
              <span className="sr-only">Compartilhada com </span>
              {label}
            </Badge>
          </span>
        );
      })}
    </span>
  );
}
