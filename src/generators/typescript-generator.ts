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
    this.traverseSchema(schema, refs, allSchemas);
    return Array.from(refs);
  }

  private traverseSchema(
    obj: any,
    refs: Set<string>,
    allSchemas: SchemaDefinitions
  ): void {
    if (!obj || typeof obj !== "object") return;

    // $ref 처리
    if (obj.$ref) {
      const refName = obj.$ref.split("/").pop();
      refs.add(refName);
      // 참조된 스키마도 재귀적으로 탐색
      if (allSchemas[refName]) {
        this.traverseSchema(allSchemas[refName], refs, allSchemas);
      }
    }

    // allOf 처리
    if (obj.allOf) {
      obj.allOf.forEach((item: any) =>
        this.traverseSchema(item, refs, allSchemas)
      );
    }

    // properties 처리
    if (obj.properties) {
      Object.values(obj.properties).forEach((prop) =>
        this.traverseSchema(prop, refs, allSchemas)
      );
    }

    // items 처리
    if (obj.items) {
      this.traverseSchema(obj.items, refs, allSchemas);
    }

    // additionalProperties 처리
    if (obj.additionalProperties) {
      this.traverseSchema(obj.additionalProperties, refs, allSchemas);
    }
  }

  private getTypeScriptType(
    schema: any,
    allSchemas: SchemaDefinitions
  ): string {
    let type = "any";

    // $ref, allOf
    if (schema.$ref) {
      type = this.getRefType(schema.$ref);
    } else if (schema.allOf) {
      type = this.getAllOfType(schema.allOf, allSchemas);
    } else {
      switch (schema.type) {
        case "array":
          type = this.getArrayType(schema, allSchemas);
          break;
        case "object":
          type = this.getObjectType(schema, allSchemas);
          break;
        default:
          type = this.getPrimitiveType(schema);
          break;
      }
    }

    // Nullable
    if (schema.nullable && type !== "any") {
      type += " | null";
    }

    return type;
  }

  private getRefType(ref: string): string {
    return ref.split("/").pop() || "any";
  }

  private getAllOfType(allOf: any[], allSchemas: SchemaDefinitions): string {
    if (allOf[0]?.$ref) {
      return this.getRefType(allOf[0].$ref);
    }
    const types = allOf
      .map((s) => this.getTypeScriptType(s, allSchemas))
      .filter((t) => t !== "any");
    return types.length > 1 ? types.join(" & ") : types[0] || "any";
  }

  private getArrayType(schema: any, allSchemas: SchemaDefinitions): string {
    if (schema.items?.$ref) {
      return `${this.getRefType(schema.items.$ref)}[]`;
    }
    // items가 배열이지만 내부 items가 없는 경우
    if (schema.items?.type === "array" && !schema.items.items) {
      console.warn(
        "Array items without type definition, defaulting to string[]"
      );
      return "string[]";
    }
    const itemType = schema.items
      ? this.getTypeScriptType(schema.items, allSchemas)
      : "any";
    return `${itemType}[]`;
  }

  private getObjectType(schema: any, allSchemas: SchemaDefinitions): string {
    if (!schema.properties) {
      return "Record<string, any>";
    }

    let objectType = "{\n";
    const required = schema.required || [];

    for (const [key, value] of Object.entries<any>(schema.properties)) {
      const optional = required.includes(key) ? "" : "?";
      const propType = this.getTypeScriptType(value, allSchemas);
      objectType += `    ${key}${optional}: ${propType};\n`;
    }
    objectType += "  }";
    return objectType;
  }

  private getPrimitiveType(schema: any): string {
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
