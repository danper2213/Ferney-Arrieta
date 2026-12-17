import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { getCoursePlans } from '@/app/(admin)/admin/courses/[courseId]/course-plans-actions';
import { LandingProgramsForm } from '@/components/admin/LandingProgramsForm';
import {
  findLandingPlan,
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

  const { data: coursesRaw = [] } = await supabase
    .from('courses')
    .select('id, title, slug, is_published')
    .order('created_at', { ascending: true });

  const courses = (coursesRaw ?? []) as {
    id: string;
    title: string;
    slug: string;
    is_published: boolean;
  }[];
  const course = pickLandingCourse(courses);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Programas</h1>
        <p className="mt-1 text-muted-foreground">
          Edita la oferta de Programa Ganador y Plataforma que ve la gente en la página de inicio.
        </p>
      </div>

      {!course ? (
        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          Primero crea y publica un curso. Los programas de la página de inicio se guardan sobre
          ese curso.
        </p>
      ) : (
        <ProgramsEditor courseId={course.id} courseTitle={course.title} />
      )}
    </div>
  );
}

async function ProgramsEditor({
  courseId,
  courseTitle,
}: {
  courseId: string;
  courseTitle: string;
}) {
  const plans = await getCoursePlans(courseId);
  const offers = resolveLandingOffers(plans);
  const ganadorPlan = findLandingPlan(plans, 'ganador');
  const plataformaPlan = findLandingPlan(plans, 'plataforma');

  return (
    <LandingProgramsForm
      courseId={courseId}
      courseTitle={courseTitle}
      programs={[
        {
          key: 'ganador',
          title: 'Programa con clases en vivo',
          planId: ganadorPlan?.id ?? null,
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
          planId: plataformaPlan?.id ?? null,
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
  );
}
