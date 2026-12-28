import type { Meta } from "@storybook/react-vite";

export default {
  title: "Integration/Screens/Phone 375x812",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "iphonex", isRotated: false } },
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
