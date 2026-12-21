import type { Meta } from "@storybook/react-vite";

export default {
  title: "Integration/Screens/Desktop 800x1280",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "desktop1280", isRotated: true } },
} satisfies Meta;

export {
  DeckList,
  DeckCreate,
  DeckEdit,
  DeckImport,
  DeckView,
  CardList,
  CardCreate,
  CardEdit,
  CardView,
  StudyStart,
  StudySession,
  StudyAnswer,
  StudyCompletion,
  StudyHistory,
  Account,
  AccountLinked,
  Settings,
  NotFound,
  Startup,
  Authenticating,
  AuthenticationError,
  ApplicationError,
} from "../support/screens";
