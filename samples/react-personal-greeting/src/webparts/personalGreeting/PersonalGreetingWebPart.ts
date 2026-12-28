import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  IPropertyPaneConfiguration,
  IPropertyPaneField,
  PropertyPaneTextField,
  PropertyPaneDropdown,
  IPropertyPaneDropdownOption,
  PropertyPaneFieldType
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart, WebPartContext } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import { ActionButton, ColorPicker, IColor, Label, Text } from '@fluentui/react';

import PersonalGreeting from './components/PersonalGreeting';
import { IPersonalGreetingProps } from './components/IPersonalGreetingProps';

export interface IPersonalGreetingWebPartProps {
  greetingText: string;
  context: WebPartContext;
  position: string;
  textColor: string;
  fontSize: number;
  backgroundColor: string;
  padding: number;
}

type ColorPropertyName = 'textColor' | 'backgroundColor';

interface IColorFieldOptions {
  label: string;
  defaultLabel: string;
  resetText: string;
  pickerStartColor: string;
}

const fontSizeOptions: IPropertyPaneDropdownOption[] = [
  {
    key: 12,
    text: '12'
  },
  {
    key: 14,
    text: '16'
  },
  {
    key: 18,
    text: '18'
  },
  {
    key: 20,
    text: '20'
  },
  {
    key: 24,
    text: '24'
  },
  {
    key: 28,
    text: '28'
  },
  {
    key: 32,
    text: '32'
  },
  {
    key: 36,
    text: '36'
  },
  {
    key: 42,
    text: '42'
  },
  {
    key: 46,
    text: '46'
  },
  {
    key: 68,
    text: '68'
  },
];

const paddingOptions: IPropertyPaneDropdownOption[] = [
  { key: 0, text: 'None' },
  { key: 8, text: 'Small (8px)' },
  { key: 16, text: 'Medium (16px)' },
  { key: 24, text: 'Large (24px)' },
  { key: 32, text: 'Extra large (32px)' }
];

const colorFieldOptions: Record<ColorPropertyName, IColorFieldOptions> = {
  textColor: {
    label: 'Text Color',
    defaultLabel: 'Section text color',
    resetText: 'Use section text color',
    pickerStartColor: '#000000'
  },
  backgroundColor: {
    label: 'Background Color',
    defaultLabel: 'Transparent',
    resetText: 'Make transparent',
    pickerStartColor: '#ffffff'
  }
};

export default class PersonalGreetingWebPart extends BaseClientSideWebPart <IPersonalGreetingWebPartProps> {

  private _themeVariant: IReadonlyTheme | undefined;

  public render(): void {
    const element: React.ReactElement<IPersonalGreetingProps> = React.createElement(
      PersonalGreeting,
      {
        greetingText: this.properties.greetingText,
        context: this.context,
        position: this.properties.position,
        textColor: this.properties.textColor,
        fontSize: this.properties.fontSize,
        backgroundColor: this.properties.backgroundColor,
        padding: this.properties.padding,
        themeVariant: this._themeVariant
      }
    );

    ReactDom.render(element, this.domElement);
  }

  // SPFx calls this during initialization and whenever the section's theme changes,
  // and re-renders the web part itself afterwards, so render() must not be called here.
  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    this._themeVariant = currentTheme;
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description: 'Use the fields below to configure the webpart. The placeholder will be removed once text has been entered into the "Greeting Text" field.'

          },
          groups: [
            {
              groupName: 'Settings',
              groupFields: [
                PropertyPaneTextField('greetingText', {
                  label: 'Greeting Text',
                }),
                PropertyPaneDropdown('position', {
                  label: 'Text Position',
                  selectedKey: 'left',
                  options: [{
                    key: 'left',
                    text: 'left'
                  },
                  {
                    key: 'center',
                    text: 'center'
                  },
                  {
                    key: 'right',
                    text: 'right'
                  }
                  ]
                }),
                PropertyPaneDropdown('fontSize', {
                  label: 'Font Size',
                  options: fontSizeOptions,
                  selectedKey: 20
                }),
                this._colorField('textColor')
              ]
            },
            {
              groupName: 'Appearance',
              groupFields: [
                this._colorField('backgroundColor'),
                PropertyPaneDropdown('padding', {
                  label: 'Padding',
                  options: paddingOptions,
                  selectedKey: this.properties.padding ?? 0
                })
              ]
            }
          ]
        }
      ]
    };
  }

  private _colorField(propertyName: ColorPropertyName): IPropertyPaneField<unknown> {
    return {
      type: PropertyPaneFieldType.Custom,
      targetProperty: propertyName,
      properties: {
        key: propertyName,
        onRender: (
          domElement: HTMLElement,
          _context?: unknown,
          changeCallback?: (targetProperty?: string, newValue?: unknown) => void
        ): void => this._renderColorField(propertyName, domElement, changeCallback),
        onDispose: this._disposeColorField
      }
    };
  }

  private _renderColorField(
    propertyName: ColorPropertyName,
    domElement: HTMLElement,
    changeCallback?: (targetProperty?: string, newValue?: unknown) => void
  ): void {
    const options = colorFieldOptions[propertyName];
    const value: string | undefined = this.properties[propertyName] || undefined;

    const colorField: React.ReactElement = React.createElement(
      React.Fragment,
      undefined,
      React.createElement(Label, undefined, options.label),
      React.createElement(Text, { variant: 'small', block: true }, `Current: ${value ?? options.defaultLabel}`),
      React.createElement(ColorPicker, {
        alphaType: 'none',
        color: value ?? options.pickerStartColor,
        onChange: (_event: React.SyntheticEvent<HTMLElement>, color: IColor): void => {
          changeCallback?.(propertyName, `#${color.hex}`);
        }
      }),
      React.createElement(ActionButton, {
        iconProps: { iconName: 'Clear' },
        disabled: value === undefined,
        text: options.resetText,
        onClick: (): void => {
          changeCallback?.(propertyName, '');
        }
      })
    );

    ReactDom.render(colorField, domElement);
  }

  private _disposeColorField = (domElement: HTMLElement): void => {
    ReactDom.unmountComponentAtNode(domElement);
  }
}
