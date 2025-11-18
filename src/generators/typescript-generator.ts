export type SchemaDefinitions = Record<string, any>;

export class TypeScriptGenerator {
  private processedSchemas = new Set<string>();

  generateFromSchema(
    schemaName: string,
    allSchemas: SchemaDefinitions
  ): string {
    this.processedSchemas.clear();
    const schema = allSchemas[schemaName];
    if (!schema) {
      return `// Schema ${schemaName} not found`;
    }
    return this.generateInterface(schemaName, schema, allSchemas);
  }

  generateInterface(
    schemaName: string,
    schema: any,
    allSchemas: SchemaDefinitions
  ): string {
    if (this.processedSchemas.has(schemaName)) {
      return "";
    }
    this.processedSchemas.add(schemaName);

    const properties = schema.properties || {};
    let interfaces = `interface ${schemaName} {\n`;

    for (const [propName, propSchema] of Object.entries<any>(properties)) {
      const optional = schema.required?.includes(propName) ? "" : "?";
      const type = this.getTypeScriptType(propSchema, allSchemas);
      interfaces += `  ${propName}${optional}: ${type};\n`;
    }

    interfaces += "}\n";

    // 참조된 스키마들을 모두 수집하고 추가
    const referencedSchemas = this.collectReferencedSchemas(schema, allSchemas);
    for (const refName of referencedSchemas) {
      if (!this.processedSchemas.has(refName)) {
        const refSchema = allSchemas[refName];
        if (refSchema) {
          interfaces +=
            "\n" + this.generateInterface(refName, refSchema, allSchemas);
        }
      }
    }

    return interfaces;
  }

  private collectReferencedSchemas(
    schema: any,
    allSchemas: SchemaDefinitions
  ): string[] {
    const refs = new Set<string>();

    const traverse = (obj: any) => {
      if (!obj || typeof obj !== "object") return;

      // $ref 처리
      if (obj.$ref) {
        const refName = obj.$ref.split("/").pop();
        refs.add(refName);
        // 참조된 스키마 내부도 재귀적으로 탐색
        if (allSchemas[refName]) {
          traverse(allSchemas[refName]);
        }
      }

      // allOf 처리
      if (obj.allOf) {
        obj.allOf.forEach((item: any) => traverse(item));
      }

      // properties 처리
      if (obj.properties) {
        Object.values(obj.properties).forEach(traverse);
      }

      // items (array) 처리
      if (obj.items) {
        traverse(obj.items);
      }

      // additionalProperties 처리
      if (obj.additionalProperties) {
        traverse(obj.additionalProperties);
      }
    };

    traverse(schema);
    return Array.from(refs);
  }

  private getTypeScriptType(
    schema: any,
    allSchemas: SchemaDefinitions
  ): string {
    // allOf 처리
    if (schema.allOf) {
      if (schema.allOf[0]?.$ref) {
        return schema.allOf[0].$ref.split("/").pop();
      }
      const types = schema.allOf
        .map((s: any) => this.getTypeScriptType(s, allSchemas))
        .filter((t: string) => t !== "any");
      return types.length > 1 ? types.join(" & ") : types[0] || "any";
    }

    if (schema.$ref) {
      return schema.$ref.split("/").pop();
    }

    if (schema.type === "array") {
      if (schema.items?.$ref) {
        return `${schema.items.$ref.split("/").pop()}[]`;
      }

      // items가 배열이지만 내부 items가 없는 경우
      if (schema.items?.type === "array" && !schema.items.items) {
        console.warn(
          "Array items without type definition, defaulting to string[]"
        );
        return "string[]"; // 또는 'unknown[]'
      }

      const itemType = schema.items
        ? this.getTypeScriptType(schema.items, allSchemas)
        : "any";
      return `${itemType}[]`;
    }

    if (schema.type === "object") {
      if (schema.properties) {
        let objectType = "{\n";
        const required = schema.required || [];

        for (const [key, value] of Object.entries<any>(schema.properties)) {
          const optional = required.includes(key) ? "" : "?";
          const type = this.getTypeScriptType(value, allSchemas);
          objectType += `    ${key}${optional}: ${type};\n`;
        }
        objectType += "  }";
        return objectType;
      }
      return "Record<string, any>";
    }

    switch (schema.type) {
      case "string":
        return schema.enum
          ? schema.enum.map((v: any) => `'${v}'`).join(" | ")
          : "string";
      case "number":
      case "integer":
        return "number";
      case "boolean":
        return "boolean";
      default:
        return "any";
    }
  }

  generateAllInterfaces(schemas: SchemaDefinitions): string {
    this.processedSchemas.clear();
    let result = "";

    for (const [schemaName, schema] of Object.entries(schemas)) {
      if (!this.processedSchemas.has(schemaName)) {
        result += this.generateInterface(schemaName, schema, schemas) + "\n";
      }
    }

    return result;
  }
}
