import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { getCoursePlans } from '@/app/(admin)/admin/courses/[courseId]/course-plans-actions';
import { LandingProgramsForm } from '@/components/admin/LandingProgramsForm';
import {
  LANDING_OFFER_SETTING_KEYS,
  parseStoredLandingOffers,
  pickLandingCourse,
  resolveLandingOffers,
} from '@/lib/landing-offers';

export default async function AdminProgramsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?error=Inicia sesión para acceder');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if ((profile as { role?: string } | null)?.role !== 'master') {
    redirect('/dashboard');
  }

  const [{ data: coursesRaw = [] }, { data: settingsRaw = [] }] = await Promise.all([
    supabase
      .from('courses')
      .select('id, title, slug, is_published')
      .order('created_at', { ascending: true }),
    supabase
      .from('app_settings')
      .select('key, value')
      .in('key', Object.values(LANDING_OFFER_SETTING_KEYS)),
  ]);

  const courses = (coursesRaw ?? []) as {
    id: string;
    title: string;
    slug: string;
    is_published: boolean;
  }[];
  const course = pickLandingCourse(courses);
  const plans = course ? await getCoursePlans(course.id) : [];
  const offers = resolveLandingOffers(
    plans,
    parseStoredLandingOffers((settingsRaw ?? []) as { key: string; value: string | null }[])
  );

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Programas</h1>
        <p className="mt-1 text-muted-foreground">
          Edita Programa Ganador y Plataforma. Hasta que guardes, la página de inicio sigue
          mostrando el texto original.
        </p>
      </div>

      <LandingProgramsForm
        programs={[
          {
            key: 'ganador',
            title: 'Programa con clases en vivo',
            name: offers.ganador.name,
            tagline: offers.ganador.tagline,
            priceLabel: offers.ganador.priceLabel,
            includes: offers.ganador.includes,
            ideal: offers.ganador.ideal,
            cta: offers.ganador.cta,
            paymentLink: offers.ganador.paymentLink ?? '',
          },
          {
            key: 'plataforma',
            title: 'Programa a tu ritmo',
            name: offers.plataforma.name,
            tagline: offers.plataforma.tagline,
            priceLabel: offers.plataforma.priceLabel,
            includes: offers.plataforma.includes,
            ideal: offers.plataforma.ideal,
            cta: offers.plataforma.cta,
            paymentLink: offers.plataforma.paymentLink ?? '',
          },
        ]}
      />
    </div>
  );
}
