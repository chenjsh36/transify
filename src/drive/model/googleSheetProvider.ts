const { google } = require('googleapis');

import { DriveAuthenticator } from '../../auth/driveAuthenticator';

export class GoogleSheetProvider {
  constructor(private authenticator: DriveAuthenticator) {}

  async create(title: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    const resource = {
      properties: {
        title,
      },
    };
    try {
      const spreadsheet = await service.spreadsheets.create({
        resource,
        fields: 'spreadsheetId',
      });
      return spreadsheet.data.spreadsheetId;
    } catch (e) {
      throw e;
    }
  }

  /**
   * Gets cell values from a Spreadsheet.
   * @param {string} spreadsheetId The spreadsheet ID.
   * @param {string} range The sheet range.
   * @return {obj} spreadsheet information
   */
  async getValues(spreadsheetId: string, range: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const result = await service.spreadsheets.values.get({
        spreadsheetId,
        range,
      });
      const numRows = result.data.values ? result.data.values.length : 0;
      console.log(`${numRows} rows retrieved.`);
      return result;
    } catch (err) {
      // TODO (developer) - Handle exception
      throw err;
    }
  }

  /**
   * Updates values in a Spreadsheet. From: https://developers.google.com/sheets/api/guides/values?hl=en_US#writing_to_a_single_range
   * @param {string} spreadsheetId The spreadsheet ID.
   * @param {string} range The range of values to update.
   * @param {object} valueInputOption Value update options.
   * @param {(string[])[]} resource A 2d array of values to update.
   * @return {obj} spreadsheet information
   */
  async update(spreadsheetId: string, range: string, valueInputOption: any, resource: any) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const result = await service.spreadsheets.values.update({
        spreadsheetId,
        range: 'SPML-1!A1:B1',
        valueInputOption: 'RAW',
        resource: {
          values: [['hello', 'world']],
        },
      });
      // console.log('update sheet', result);
      return result;
    } catch (e) {
      throw e;
    }
  }
}

function sheet(auth: any): any {
  const sheets = google.sheets({ version: 'v4', auth });
  return sheets;
}
