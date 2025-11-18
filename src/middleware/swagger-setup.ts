import { INestApplication } from "@nestjs/common";
import { OpenAPIObject, SwaggerModule } from "@nestjs/swagger";
import * as fs from "fs";
import * as path from "path";
import { TypeScriptGenerator } from "../generators/typescript-generator";

export interface SwaggerTypeScriptOptions {
  path?: string;
  customCss?: string;
  swaggerOptions?: any;
}

export function setupSwaggerWithTypeScript(
  app: INestApplication,
  apiPath: string,
  document: OpenAPIObject,
  options: SwaggerTypeScriptOptions = {}
): void {
  // 정적 파일 경로 설정
  const assetsPath = path.join(__dirname, "../assets");
  const pluginJs = fs.readFileSync(
    path.join(assetsPath, "swagger-typescript-plugin.js"),
    "utf-8"
  );

  SwaggerModule.setup(apiPath, app, document, {
    patchDocumentOnRequest: (req, res, doc: OpenAPIObject) => {
      return patchDocumentWithTypeScript(doc);
    },
    customJs: "/swagger-typescript-plugin.js",
    swaggerOptions: {
      persistAuthorization: true,
      ...options.swaggerOptions,
    },
    customCss: options.customCss,
    customJsStr: pluginJs, // 인라인으로 주입
  });
}

function patchDocumentWithTypeScript(doc: OpenAPIObject): OpenAPIObject {
  const generator = new TypeScriptGenerator();
  const schemas = doc.components?.schemas || {};

  // 스키마에 x-typescript 추가
  Object.keys(schemas).forEach((schemaName) => {
    const schema = schemas[schemaName];
    const typescript = generator.generateFromSchema(schemaName, schemas);
    schema["x-typescript"] = typescript;
  });

  // 엔드포인트별 요청/응답에 추가
  Object.keys(doc.paths || {}).forEach((pathKey) => {
    const pathItem = doc.paths![pathKey];

    Object.keys(pathItem).forEach((method) => {
      if (["get", "post", "put", "patch", "delete"].includes(method)) {
        const operation = (pathItem as any)[method];

        // Request Body
        const requestSchema =
          operation.requestBody?.content?.["application/json"]?.schema;
        if (requestSchema?.$ref) {
          const refName = requestSchema.$ref.split("/").pop();
          if (refName && schemas[refName]) {
            requestSchema["x-typescript"] = generator.generateFromSchema(
              refName,
              schemas
            );
          }
        }

        // Responses
        Object.keys(operation.responses || {}).forEach((status) => {
          const response = operation.responses[status];
          const responseSchema = response.content?.["application/json"]?.schema;
          if (responseSchema?.$ref) {
            const refName = responseSchema.$ref.split("/").pop();
            if (refName && schemas[refName]) {
              responseSchema["x-typescript"] = generator.generateFromSchema(
                refName,
                schemas
              );
            }
          }
        });
      }
    });
  });

  return doc;
}
