using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace DXClean.ProductionManager.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ExtendProductoFormulaDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM lote_ingredientes;
                DELETE FROM lotes;
                DELETE FROM formula_detalles WHERE producto_id = 1;
                DELETE FROM productos WHERE id = 1;
                DELETE FROM materias_primas WHERE id IN (1, 2, 3, 4);
                """);

            migrationBuilder.AddColumn<decimal>(
                name: "adicionales",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "caracteristicas",
                table: "productos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_final_prov1",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_final_prov2",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_final_prov3",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_produccion_prov1",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_produccion_prov2",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_produccion_prov3",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "costo_total_formula",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "enfoque",
                table: "productos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "lote_referencia_litros",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "margen_objetivo_pct",
                table: "productos",
                type: "numeric(18,4)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "uso_recomendado",
                table: "productos",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "volumen_referencia_litros",
                table: "productos",
                type: "numeric(18,4)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.CreateTable(
                name: "procedimientos_fabricacion",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    producto_id = table.Column<int>(type: "integer", nullable: false),
                    paso = table.Column<int>(type: "integer", nullable: false),
                    proceso = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    instruccion = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_procedimientos_fabricacion", x => x.id);
                    table.ForeignKey(
                        name: "FK_procedimientos_fabricacion_productos_producto_id",
                        column: x => x.producto_id,
                        principalTable: "productos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "producto_precios_presentacion",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    producto_id = table.Column<int>(type: "integer", nullable: false),
                    concepto = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    costo_referencia = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    precio_min = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    precio_max = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    precio_promedio = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    margen_pct = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    margen_texto = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    precios_venta_json = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_producto_precios_presentacion", x => x.id);
                    table.ForeignKey(
                        name: "FK_producto_precios_presentacion_productos_producto_id",
                        column: x => x.producto_id,
                        principalTable: "productos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_procedimientos_fabricacion_producto_id_paso",
                table: "procedimientos_fabricacion",
                columns: new[] { "producto_id", "paso" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_producto_precios_presentacion_producto_id",
                table: "producto_precios_presentacion",
                column: "producto_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "procedimientos_fabricacion");

            migrationBuilder.DropTable(
                name: "producto_precios_presentacion");

            migrationBuilder.DropColumn(
                name: "adicionales",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "caracteristicas",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_final_prov1",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_final_prov2",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_final_prov3",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_produccion_prov1",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_produccion_prov2",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_produccion_prov3",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "costo_total_formula",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "enfoque",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "lote_referencia_litros",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "margen_objetivo_pct",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "uso_recomendado",
                table: "productos");

            migrationBuilder.DropColumn(
                name: "volumen_referencia_litros",
                table: "productos");

            migrationBuilder.InsertData(
                table: "materias_primas",
                columns: new[] { "id", "costo_por_kg", "fecha_creacion", "nombre", "punto_reorden", "stock_actual_kg" },
                values: new object[,]
                {
                    { 1, 0.5000m, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Agua Desionizada", 500.0000m, 5000.0000m },
                    { 2, 12.5000m, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Surfactante Aniónico", 100.0000m, 800.0000m },
                    { 3, 25.0000m, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Fragancia Limón", 10.0000m, 50.0000m },
                    { 4, 18.0000m, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Conservante", 5.0000m, 30.0000m }
                });

            migrationBuilder.InsertData(
                table: "productos",
                columns: new[] { "id", "densidad_teorica", "descripcion", "estado", "fecha_creacion", "nombre" },
                values: new object[] { 1, 1.0200m, "Detergente para limpieza general", 1, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Detergente Líquido Multiusos" });

            migrationBuilder.InsertData(
                table: "formula_detalles",
                columns: new[] { "id", "materia_prima_id", "porcentaje", "producto_id" },
                values: new object[,]
                {
                    { 1, 1, 85.0000m, 1 },
                    { 2, 2, 10.0000m, 1 },
                    { 3, 3, 3.5000m, 1 },
                    { 4, 4, 1.5000m, 1 }
                });
        }
    }
}
