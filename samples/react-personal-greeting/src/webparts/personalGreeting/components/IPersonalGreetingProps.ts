import { WebPartContext } from "@microsoft/sp-webpart-base";
import { IReadonlyTheme } from "@microsoft/sp-component-base";


export interface IPersonalGreetingProps {
  greetingText: string;
  context: WebPartContext;
  position: string;
  textColor: string;
  fontSize: number;
  backgroundColor: string;
  padding: number;
  themeVariant: IReadonlyTheme | undefined;
}
