import { INestApplication } from "@nestjs/common";
import { OpenAPIObject, SwaggerModule } from "@nestjs/swagger";
import { readFileSync } from "fs";
import { join } from "path";
import { TypeScriptGenerator } from "../generators/typescript-generator";

export interface SwaggerTypeScriptOptions {
  path?: string;
  customCss?: string;
  swaggerOptions?: any;
}

export function setupSwaggerWithTypeScript(
  app: INestApplication,
  path: string,
  document: OpenAPIObject,
  options?: SwaggerTypeScriptOptions
): void {
  const generator = new TypeScriptGenerator();
  const schemas = document.components?.schemas || {};

  // TypeScript 인터페이스 맵 생성
  const typeScriptMap: Record<string, any> = {};

  Object.entries(document.paths || {}).forEach(
    ([pathKey, pathItem]: [string, any]) => {
      ["get", "post", "put", "patch", "delete"].forEach((method) => {
        const operation = pathItem[method];
        if (!operation) return;

        const operationId = operation.operationId;
        if (!operationId) return;

        typeScriptMap[operationId] = {
          request: null,
          responses: {},
          query: null,
        };

        // Request Parameters
        if (operation.parameters) {
          const queryParams = operation.parameters.filter(
            (p: any) => p.in === "query"
          );

          if (queryParams.length > 0) {
            const querySchema = {
              type: "object",
              properties: {} as Record<string, any>,
              required: [] as string[],
            };

            queryParams.forEach((p: any) => {
              querySchema.properties[p.name] = p.schema || { type: "any" };
              if (p.required) {
                querySchema.required.push(p.name);
              }
            });

            let foundSchemaName = null;
            const queryKeys = Object.keys(querySchema.properties)
              .sort()
              .join(",");

            for (const [name, schema] of Object.entries(schemas)) {
              if (
                (schema as any).type === "object" &&
                (schema as any).properties
              ) {
                const schemaKeys = Object.keys((schema as any).properties)
                  .sort()
                  .join(",");
                if (queryKeys === schemaKeys) {
                  foundSchemaName = name;
                  break;
                }
              }
            }

            let finalSchemaName: string;

            if (foundSchemaName) {
              finalSchemaName = foundSchemaName;
            } else {
              const parts = operationId.split("_");

              if (parts.length === 2) {
                const [controllerName, methodName] = parts;

                const cleanController = controllerName.replace(
                  "Controller",
                  ""
                );

                const cleanMethod =
                  methodName.charAt(0).toUpperCase() + methodName.slice(1);

                finalSchemaName = `${cleanController}${cleanMethod}Query`;
              } else {
                const cleanName = operationId
                  .replace(/Controller/g, "")
                  .replace(/_/g, "")
                  .replace(/V\d+/, "");
                finalSchemaName = `${cleanName}Query`;
              }

              schemas[finalSchemaName] = querySchema;
            }

            typeScriptMap[operationId].query = generator.generateFromSchema(
              finalSchemaName,
              schemas
            );
          }
        }

        // Request Body
        if (operation.requestBody?.content?.["application/json"]?.schema) {
          const schema =
            operation.requestBody.content["application/json"].schema;
          typeScriptMap[operationId].request = getTypeScriptFromSchema(
            schema,
            schemas,
            generator
          );
        }

        // 응답
        Object.entries(operation.responses || {}).forEach(
          ([statusCode, response]: [string, any]) => {
            if (response.content?.["application/json"]?.schema) {
              const schema = response.content["application/json"].schema;
              typeScriptMap[operationId].responses[statusCode] =
                getTypeScriptFromSchema(schema, schemas, generator);
            }
          }
        );
      });
    }
  );

  // 타입스크립트 데이터를 static 파일로 제공
  app.use("/swagger-typescript-data.js", (req: any, res: any) => {
    res.type("application/javascript");
    res.send(
      `window.__TYPESCRIPT_INTERFACES__ = ${JSON.stringify(
        typeScriptMap,
        null,
        2
      )};`
    );
  });

  // Plugin JS 제공
  const pluginPath = join(__dirname, "../assets/swagger-typescript-plugin.js");
  const pluginScript = readFileSync(pluginPath, "utf-8");

  app.use("/swagger-typescript-plugin.js", (req: any, res: any) => {
    res.type("application/javascript");
    res.send(pluginScript);
  });

  // Swagger UI 설정
  SwaggerModule.setup(path, app, document, {
    customJs: ["/swagger-typescript-data.js", "/swagger-typescript-plugin.js"],
    ...options,
  });
}

function getTypeScriptFromSchema(
  schema: any,
  allSchemas: any,
  generator: TypeScriptGenerator
): string {
  if (schema.$ref) {
    const schemaName = schema.$ref.split("/").pop();
    return generator.generateFromSchema(schemaName, allSchemas);
  }

  if (schema.type === "array" && schema.items?.$ref) {
    const schemaName = schema.items.$ref.split("/").pop();
    return generator.generateFromSchema(schemaName, allSchemas);
  }

  return "";
}
