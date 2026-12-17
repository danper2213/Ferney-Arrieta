'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  saveLandingPrograms,
  type LandingProgramInput,
} from '@/app/(admin)/admin/programs/actions';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export type LandingProgramDraft = LandingProgramInput & {
  key: 'ganador' | 'plataforma';
  title: string;
};

type ProgramFormState = Omit<LandingProgramDraft, 'includes'> & {
  includesText: string;
};

type LandingProgramsFormProps = {
  courseId: string;
  courseTitle: string;
  programs: [LandingProgramDraft, LandingProgramDraft];
};

function lines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function LandingProgramsForm({
  courseId,
  courseTitle,
  programs,
}: LandingProgramsFormProps) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<ProgramFormState[]>(() =>
    programs.map((program) => ({
      ...program,
      includesText: program.includes.join('\n'),
    }))
  );
  const [isPending, startTransition] = useTransition();

  const update = (index: number, patch: Partial<ProgramFormState>) => {
    setDrafts((current) =>
      current.map((draft, draftIndex) => (draftIndex === index ? { ...draft, ...patch } : draft))
    );
  };

  const save = () => {
    const [ganador, plataforma] = drafts;
    startTransition(async () => {
      const result = await saveLandingPrograms({
        courseId,
        ganador: {
          planId: ganador.planId,
          name: ganador.name,
          tagline: ganador.tagline,
          priceLabel: ganador.priceLabel,
          includes: lines(ganador.includesText),
          ideal: ganador.ideal,
          cta: ganador.cta,
          paymentLink: ganador.paymentLink,
        },
        plataforma: {
          planId: plataforma.planId,
          name: plataforma.name,
          tagline: plataforma.tagline,
          priceLabel: plataforma.priceLabel,
          includes: lines(plataforma.includesText),
          ideal: plataforma.ideal,
          cta: plataforma.cta,
          paymentLink: plataforma.paymentLink,
        },
      });

      if ('error' in result) {
        toast.error(result.error);
        return;
      }

      if (result.warning) {
        toast.warning(result.warning);
      } else {
        toast.success('Programas actualizados en la página de inicio');
      }
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Estos textos aparecen en la página de inicio, en las tarjetas de los dos programas del
        curso <span className="font-medium text-foreground">{courseTitle}</span>. Un beneficio por
        línea. Si el enlace de pago queda vacío, el botón abre WhatsApp.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        {drafts.map((draft, index) => (
          <section key={draft.key} className="space-y-4 rounded-xl border p-4 sm:p-5">
            <h2 className="text-lg font-semibold">{draft.title}</h2>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-name`}>Nombre</Label>
              <Input
                id={`${draft.key}-name`}
                value={draft.name}
                onChange={(event) => update(index, { name: event.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-tagline`}>Subtítulo</Label>
              <Input
                id={`${draft.key}-tagline`}
                value={draft.tagline}
                onChange={(event) => update(index, { tagline: event.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-price`}>Precio</Label>
              <Input
                id={`${draft.key}-price`}
                value={draft.priceLabel}
                onChange={(event) => update(index, { priceLabel: event.target.value })}
                placeholder="$300.000 / mes"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-includes`}>Qué incluye</Label>
              <Textarea
                id={`${draft.key}-includes`}
                value={draft.includesText}
                onChange={(event) => update(index, { includesText: event.target.value })}
                rows={8}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-ideal`}>Para quién es</Label>
              <Textarea
                id={`${draft.key}-ideal`}
                value={draft.ideal}
                onChange={(event) => update(index, { ideal: event.target.value })}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-cta`}>Texto del botón</Label>
              <Input
                id={`${draft.key}-cta`}
                value={draft.cta}
                onChange={(event) => update(index, { cta: event.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${draft.key}-payment`}>Enlace de pago</Label>
              <Input
                id={`${draft.key}-payment`}
                type="url"
                inputMode="url"
                value={draft.paymentLink}
                onChange={(event) => update(index, { paymentLink: event.target.value })}
                placeholder="https://"
              />
            </div>
          </section>
        ))}
      </div>

      <Button type="button" onClick={save} disabled={isPending}>
        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Guardar programas
      </Button>
    </div>
  );
}
