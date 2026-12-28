import * as React from 'react';
import styles from './PersonalGreeting.module.scss';
import { IPersonalGreetingProps } from './IPersonalGreetingProps';
import { DefaultButton, Icon } from '@fluentui/react';

export default class PersonalGreeting extends React.Component<IPersonalGreetingProps, {}> {
  public render(): React.ReactElement<IPersonalGreetingProps> {
    const { themeVariant } = this.props;

    // An empty text color falls back to the text color of the section the web part sits in.
    // An empty background color leaves the web part transparent, so the section background shows through.
    const rootStyles: React.CSSProperties = {
      color: this.props.textColor || themeVariant?.semanticColors?.bodyText,
      backgroundColor: this.props.backgroundColor || 'transparent',
      padding: this.props.padding || 0
    };

    const titleStyles: React.CSSProperties = {
      textAlign: this.props.position as React.CSSProperties['textAlign'],
      fontSize: this.props.fontSize
    };

    return (
      <div className={ styles.personalGreeting } style={rootStyles}>
        {this.props.greetingText === undefined || this.props.greetingText === null ?
        <div className={styles.placeholder}>
          <Icon className={styles.placeholderIcon} iconName='Edit' />
          <div className={styles.placeholderTitle}>Configure the web part</div>
          <div className={styles.placeholderDescription}>Please configure the web part</div>
          <DefaultButton text='Configure' onClick={this._onConfigure} />
        </div>
        : <div className={ styles.title } style={titleStyles}>{this.props.greetingText} {this.props.context.pageContext.user.displayName}</div>
        }
      </div>
    );
  }

  private _onConfigure = (): void => {
    this.props.context.propertyPane.open();
  };

}
