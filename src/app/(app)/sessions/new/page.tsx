import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { createBlankSession } from "@/modules/sessions/actions";
import { requirePermission } from "@/modules/auth/session";
import { GeneratorForm } from "./GeneratorForm";

export default async function NewSessionPage() {
  await requirePermission("session.manage");
  return (
    <>
      <PageHeader title="New training session" description="Start from an AI-assisted brief or build it manually." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="AI-assisted draft" description="Type the brief the way you'd tell your assistant." />
          <CardBody><GeneratorForm /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Blank session" description="Plan every phase yourself." />
          <CardBody>
            <form action={createBlankSession} className="space-y-4">
              <Field label="Title"><Input name="title" required placeholder="e.g. Tuesday — shape and finishing" /></Field>
              <Button type="submit" variant="outline">Create blank session</Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
