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

    // 참조된 스키마 처리
    for (const [propName, propSchema] of Object.entries<any>(properties)) {
      if (propSchema.$ref) {
        const refName = propSchema.$ref.split("/").pop();
        const refSchema = allSchemas[refName];
        if (refSchema && !this.processedSchemas.has(refName)) {
          interfaces +=
            "\n" + this.generateInterface(refName, refSchema, allSchemas);
        }
      } else if (propSchema.type === "array" && propSchema.items?.$ref) {
        const refName = propSchema.items.$ref.split("/").pop();
        const refSchema = allSchemas[refName];
        if (refSchema && !this.processedSchemas.has(refName)) {
          interfaces +=
            "\n" + this.generateInterface(refName, refSchema, allSchemas);
        }
      }
    }

    return interfaces;
  }

  private getTypeScriptType(
    schema: any,
    allSchemas: SchemaDefinitions
  ): string {
    if (schema.$ref) {
      return schema.$ref.split("/").pop();
    }

    if (schema.type === "array") {
      if (schema.items?.$ref) {
        return `${schema.items.$ref.split("/").pop()}[]`;
      }
      const itemType = schema.items
        ? this.getTypeScriptType(schema.items, allSchemas)
        : "any";
      return `${itemType}[]`;
    }

    if (schema.type === "object") {
      if (schema.properties) {
        let objectType = "{\n";
        for (const [key, value] of Object.entries<any>(schema.properties)) {
          const optional = schema.required?.includes(key) ? "" : "?";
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
