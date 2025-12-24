import { DriveExtensionSettings } from './driveExtensionSettings';
import { DriveAuthenticator } from './auth/driveAuthenticator';
import { window } from 'vscode';

export class CredentialsConfigurator {
  private settings = new DriveExtensionSettings();

  constructor(public authenticator: DriveAuthenticator) {}

  checkCredentialsConfigured(): void {
    if (this.settings.isAlertMissingCredentials()) {
      this.authenticator
        .checkCredentialsConfigured()
        .then(() => {})
        .catch(() => {
          const yesButton = 'Yes';
          const dontShowAgain = `Don't show again`;
          window
            .showInformationMessage(
              `It looks like you don't have Google Drive API credentials configured. Do you want to configure them now?`,
              yesButton,
              'No',
              dontShowAgain
            )
            .then(selectedButton => {
              switch (selectedButton) {
                case yesButton:
                  this.configureCredentials();
                  break;
                case dontShowAgain:
                  this.settings.updateAlertMissingCredentials(false);
                  break;
              }
            });
        });
    }
  }

  configureCredentials(): Promise<void> {
    window.showInformationMessage(
      'Please select the credentials file previously generated from your Google API Console.'
    );

    return new Promise((resolve, reject) => {
      window
        .showOpenDialog({
          filters: {
            'Google credentials (*.json)': ['json'],
          },
        })
        .then(files => {
          if (files && files.length > 0) {
            const selectedCredentialsFile = files[0].fsPath;
            return this.authenticator
              .storeApiCredentials(selectedCredentialsFile)
              .then(() => {
                window.showInformationMessage('Credentials successfully stored!');
                resolve();
              })
              .catch(err => {
                window.showErrorMessage(err);
                reject(err);
              });
          } else {
            window.showWarningMessage(`'Configure credentials' operation canceled by user.`);
            reject(new Error('Configure credentials operation canceled by user.'));
          }
        })
    });
  }

  clearCredentialsAndToken(): void {
    this.authenticator
      .clearCredentialsAndToken()
      .then(() => {
        window
          .showInformationMessage('Already clear Google Drive API credentials configured.');
      })
      .catch(() => {
        window
          .showInformationMessage('Clear Google Drive API credentials configured failed. Credentials may not existed.');
      });
  }
}
