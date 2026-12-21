import type { Meta } from "@storybook/react-vite";

export default {
  title: "Integration/Screens/Compact 320x568",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "iphone5", isRotated: false } },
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
