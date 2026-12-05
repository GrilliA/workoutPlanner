import { CreateWorkout, saveNewTemplate } from "@features/programs";

export default function NewTemplatePage() {
  return (
    <CreateWorkout
      enableTxtImport
      adapters={{
        saveNew: saveNewTemplate,
        successPath: "/templates",
        backHref: "/templates",
      }}
    />
  );
}
