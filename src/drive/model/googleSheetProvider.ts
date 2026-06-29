import * as os from 'os';
import { google, sheets_v4 } from 'googleapis';
import { window } from 'vscode';
import { TransifyKeyMap } from '../../apis/transify';
import { getTransifyResourceUrl } from '../../utils/configuration';

import { DriveAuthenticator } from '../../auth/driveAuthenticator';

export interface TransifySheetEntry {
  key: string;
  resourceId: string;
  resourceUrl: string;
  content: string;
  dev: string;
  updateTime: string;
  action: string;
}

export class GoogleSheetProvider {
  constructor(private authenticator: DriveAuthenticator) {}

  /**
   * From https://developers.google.com/sheets/api/guides/create?hl=en_US
   * Create a google spreadsheet
   * @param {string} title Spreadsheets title
   * @return {string} Created spreadsheets ID
   */
  async createSpreadsheet(title: string) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.create({
        requestBody: {
          properties: {
            title,
          },
        },
      });
      return res.data;
    } catch (e) {
      throw e;
    }
  }

  async getSpreadsheet(params: sheets_v4.Params$Resource$Spreadsheets$Get) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.get(params);
      return res.data;
    } catch (e) {
      throw e;
    }
  }

  async addSheet(params: { title: string; spreadsheetId: string }) {
    const auth = await this.authenticator.authenticate();
    const service = sheet(auth);
    try {
      const res = await service.spreadsheets.batchUpdate({
        spreadsheetId: params.spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: params.title,
                },
              },
            },
          ],
        },
      });
    } catch (e) {}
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
      return result?.data?.values ?? [];
    } catch (err) {
      // TODO (developer) - Handle exception
      throw err;
    }
  }

  parseResourceIdFromUrl(resourceUrl: string): string {
    if (!resourceUrl) {
      return '';
    }
    const match = /\/resources\/([^/?#]+)/.exec(resourceUrl);
    return match?.[1] ?? '';
  }

  async getTransifySheetEntries({
    spreadsheetId,
    sheetTitle,
  }: {
    spreadsheetId: string;
    sheetTitle: string;
  }): Promise<TransifySheetEntry[]> {
    const valueRange = `${sheetTitle}!A2:F`;
    const rows = await this.getValues(spreadsheetId, valueRange);
    const deduped = new Map<string, TransifySheetEntry>();

    rows.forEach((row: string[]) => {
      const [key = '', resourceUrl = '', content = '', dev = '', updateTime = '', action = ''] = row;
      const trimmedKey = key.trim();
      if (!trimmedKey) {
        return;
      }
      const resourceId = this.parseResourceIdFromUrl(resourceUrl.trim());
      if (!resourceId) {
        return;
      }
      deduped.set(trimmedKey, {
        key: trimmedKey,
        resourceId,
        resourceUrl: resourceUrl.trim(),
        content,
        dev,
        updateTime,
        action,
      });
    });

    return Array.from(deduped.values());
  }

  /**
   * Updates values in a Spreadsheet. From: https://developers.google.com/sheets/api/guides/values?hl=en_US#writing_to_a_single_range
   * @param {string} spreadsheetId The spreadsheet ID.
   * @param {string} range The range of values to update.
   * @param {object} valueInputOption Value update options.
   * @param {(string[])[]} resource A 2d array of values to update.
   * @return {obj} spreadsheet information
   */
  async update(spreadsheetId: string, range: string, valueInputOption: string, values: any[][]) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);
    try {
      const result = service.spreadsheets.values.update({
        spreadsheetId,
        range: range, // 'SPML-1!A1:B1',
        valueInputOption: valueInputOption, // 'RAW',
        requestBody: {
          values: values, // [['requst', 'body']],
        },
      });
      return result;
    } catch (e) {
      throw e;
    }
  }

  async append({
    spreadsheetId,
    range,
    valueInputOption,
    values,
  }: {
    spreadsheetId: string;
    range: string;
    valueInputOption: string;
    values: any[][];
  }) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);
    return service.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption,
      requestBody: {
        values,
      },
    });
  }

  /**
   * Return jira ID from jira number
   * @param sheetTitle eg: SMPL-10086
   * @returns 10086
   */
  getIdFromSheetTitle(sheetTitle?: string) {
    if (!sheetTitle) {
      return Date.now();
    }
    const id = +sheetTitle.split('-')?.[1];
    if (isNaN(id)) {
      return Date.now();
    }
    return id;
  }

  async initTransifySheet({
    service,
    spreadsheetId,
    sheetId,
    sheetTitle,
  }: {
    service: sheets_v4.Sheets,
    spreadsheetId: string;
    sheetId: number;
    sheetTitle?: string;
  }) {
    return service.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          // 创建 sheet 
          {
            addSheet: {
              properties: {
                title: sheetTitle,
                sheetId: sheetId,
                index: 0,
              },
            },
          },
          // 配置 header 行样式
          {
            repeatCell: {
              range: {
                sheetId: sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: {
                    red: 0.0,
                    green: 0.0,
                    blue: 0.0,
                  },
                  
                  textFormat: {
                    foregroundColor: {
                      red: 1.0,
                      green: 1.0,
                      blue: 1.0,
                    },
                    fontSize: 12,
                    bold: true,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
          // 配置整个 sheet 的样式
          {
            repeatCell: {
              range: {
                sheetId: sheetId,
              },
              cell: {
                userEnteredFormat: {
                  horizontalAlignment: 'LEFT',
                  verticalAlignment: 'TOP',
                  wrapStrategy: 'WRAP',
                }
              },
              fields: 'userEnteredFormat(horizontalAlignment,verticalAlignment,wrapStrategy)',
            }
          },
          // 固定第一行
          {
            updateSheetProperties: {
              properties: {
                sheetId: sheetId,
                gridProperties: {
                  frozenRowCount: 1,
                },
              },
              fields: 'gridProperties.frozenRowCount',
            },
          },
          // 更新 key 列的宽度
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: 1,
              },
              properties: {
                pixelSize: 200,
              },
              fields: 'pixelSize',
            },
          },
          // 更新 resource 列的宽度              
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 1,
                endIndex: 2,
              },
              properties: {
                pixelSize: 260,
              },
              fields: 'pixelSize',
            },
          },
          // 更新 content 列的宽度              
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 2,
                endIndex: 3,
              },
              properties: {
                pixelSize: 300,
              },
              fields: 'pixelSize',
            },
          },
          // 更新 devs 列的宽度
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 3,
                endIndex: 4,
              },
              properties: {
                pixelSize: 230,
              },
              fields: 'pixelSize',
            },
          },
          // 更新 update time 列的宽度
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 4,
                endIndex: 5,
              },
              properties: {
                pixelSize: 180,
              },
              fields: 'pixelSize',
            },
          },
          // 更细 create/update 列的宽度
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 5,
                endIndex: 6,
              },
              properties: {
                pixelSize: 150,
              },
              fields: 'pixelSize',
            },
          },
          // 初始化 header
          {
            appendCells: {
              sheetId: sheetId,
              fields: 'userEnteredValue(stringValue)',
              rows: [
                {
                  values: [
                    {
                      userEnteredValue: {
                        stringValue: 'Key',
                      }
                    },
                    {
                      userEnteredValue: {
                        stringValue: 'Resource',
                      },
                    },
                    {
                      userEnteredValue: {
                        stringValue: 'Content',
                      }
                    },
                    {
                      userEnteredValue: {
                        stringValue: 'Dev',
                      }
                    },
                    {
                      userEnteredValue: {
                        stringValue: 'Update Time',
                      }
                    },
                    {
                      userEnteredValue: {
                        stringValue: "Create / Update",
                      }
                    },
                  ]
                }
              ]
            }
          },
        ],
      },
    });
  }

  async appendTransifyKeys({
    spreadsheetId,
    resource,
    transifyKeyMap,
    sheetTitle,
    isUpdate = false,
  }: {
    spreadsheetId: string;
    resource: string;
    transifyKeyMap: TransifyKeyMap;
    sheetTitle?: string;
    isUpdate?: boolean;
  }) {
    const auth = await this.authenticator.authenticate();
    const service: sheets_v4.Sheets = sheet(auth);

    let targetSheets: sheets_v4.Schema$Sheet[] = [];

    // 1. Check if spread sheet and sheet exist
    try {
      const spreadsheet = await service.spreadsheets.get({
        spreadsheetId,
      });
      targetSheets = spreadsheet?.data?.sheets ?? [];
    } catch (e: any) {
      window.showErrorMessage(`Get spread sheet [${spreadsheetId}] failed: ${e.message}`);
      throw e;
    }

    // 2. Add sheet and init sheet if sheet not exist
    let targetSheet = targetSheets.find(item => item.properties?.title === sheetTitle);
    let targetSheetId = targetSheet?.properties?.sheetId;
    const ifSheetExist = !!targetSheet;
    if (!ifSheetExist) {
      try {
        targetSheetId = this.getIdFromSheetTitle(sheetTitle);
        await this.initTransifySheet({
          service,
          spreadsheetId,
          sheetId: targetSheetId,
          sheetTitle,
        });
        window.showInformationMessage(
          `Add sheet [${sheetTitle}] to spread sheet [${spreadsheetId}] success`
        );
      } catch (e: any) {
        window.showErrorMessage(
          `Add sheet [${sheetTitle}] to spread sheet [${spreadsheetId}] failed: ${e.message}`
        );
        throw e;
      }
    }

    // 3. calc new transify key infos
    const resourceUrl = getTransifyResourceUrl(resource);
    const values: string[][] = [];
    const date = new Date().toLocaleString();
    const username = os.userInfo().username;
    const action = isUpdate ? 'update' : 'create';
    Object.keys(transifyKeyMap).forEach(key => {
      const content = transifyKeyMap[key];
      values.push([key, resourceUrl, content, username, date, action]);
    });

    // 4. Check if already in sheet if is update 
    let existKeyMap: {[key: string]: {values: string[], index: number}} = {};
    let values2Update: { values: string[], index: number }[] = [];
    let values2Append: string[][] = [];
    if (ifSheetExist && isUpdate) {
      const valueRange = `${sheetTitle}!A2:F`;
      const sheetValues = await this.getValues(spreadsheetId, valueRange);
      sheetValues.forEach((sheetValue, index) => {
        const [key] = sheetValue;
        existKeyMap[key] = { values: sheetValue, index };
      });
      
      values.forEach((sheetValue, index) => {
        const [key] = sheetValue;  
        if (existKeyMap[key]) {
          const newValues = [...sheetValue.slice(0, -1), ...existKeyMap[key].values.slice(-1)];
          values2Update.push({ values: newValues, index: existKeyMap[key].index});
        } else {
          values2Append.push(sheetValue);
        }
      });
    } else {
      values2Append = values;
    }

    const cells2Append: sheets_v4.Schema$RowData[] = values2Append.map(sheetValue => {
      const [key, resource, content, dev, updateTime, oper] = sheetValue;
      return {
        values: [
          {
            userEnteredValue: {
              stringValue: key,
            }
          },
          {
            userEnteredValue: {
              stringValue: resource,
            },
            textFormatRuns: [
              {
                format: {
                  link: {
                    uri: resource,
                  }
                }
              }
            ]
          },
          {
            userEnteredValue: {
              stringValue: content,
            }
          },
          {
            userEnteredValue: {
              stringValue: dev,
            }
          },
          {
            userEnteredValue: {
              stringValue: updateTime,
            }
          },
          {
            userEnteredValue: {
              stringValue: oper,
            }
          },
        ]
      };
    });
    const cells2UpdateRequestData: sheets_v4.Schema$Request[] = values2Update.map(({index, values}: {index: number, values: string[]}) => {
      const [key, resource, content, dev, updateTime, oper] = values;
      return {
        updateCells: {
          fields: 'userEnteredValue,textFormatRuns',
          range: {
            sheetId: targetSheetId,
            startRowIndex: index + 1,
            endRowIndex: index + 2,
            startColumnIndex: 0,
            endColumnIndex: values.length,
          },
          rows: [{
            values: [
              {
                userEnteredValue: {
                  stringValue: key,
                }
              },
              {
                userEnteredValue: {
                  stringValue: resource,
                },
                textFormatRuns: [
                  {
                    format: {
                      link: {
                        uri: resource,
                      }
                    }
                  }
                ]
              },
              {
                userEnteredValue: {
                  stringValue: content,
                }
              },
              {
                userEnteredValue: {
                  stringValue: dev,
                }
              },
              {
                userEnteredValue: {
                  stringValue: updateTime,
                }
              },
              {
                userEnteredValue: {
                  stringValue: oper,
                }
              },
            ]
          }]
        }
      };
    });
    try {
      await service.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              appendCells: {
                sheetId: targetSheetId,
                fields: "userEnteredValue,textFormatRuns",
                rows: cells2Append
              }
            },
            ...cells2UpdateRequestData,
          ]
        }
      });
      window.showInformationMessage(
        `Sync transify keys [${Object.keys(transifyKeyMap).join(
          ', '
        )}] to spread sheet [${spreadsheetId}] title [${sheetTitle}] success`
      );
    } catch (e: any) {
      window.showErrorMessage(
        `Sync transify keys [${Object.keys(transifyKeyMap).join(
          ', '
        )}] to spread sheet [${spreadsheetId}] title [${sheetTitle}] failed: ${e.message}`
      );
      throw e;
    }
  }
}

function sheet(auth: any): sheets_v4.Sheets {
  const sheets: sheets_v4.Sheets = google.sheets({ version: 'v4', auth });
  return sheets;
}
