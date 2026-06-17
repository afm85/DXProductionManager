using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace DXClean.ProductionManager.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "materias_primas",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nombre = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    costo_por_kg = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    stock_actual_kg = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    punto_reorden = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    fecha_creacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_materias_primas", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "productos",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    nombre = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    descripcion = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    densidad_teorica = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    estado = table.Column<int>(type: "integer", nullable: false),
                    fecha_creacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_productos", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "formula_detalles",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    producto_id = table.Column<int>(type: "integer", nullable: false),
                    materia_prima_id = table.Column<int>(type: "integer", nullable: false),
                    porcentaje = table.Column<decimal>(type: "numeric(18,4)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_formula_detalles", x => x.id);
                    table.ForeignKey(
                        name: "FK_formula_detalles_materias_primas_materia_prima_id",
                        column: x => x.materia_prima_id,
                        principalTable: "materias_primas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_formula_detalles_productos_producto_id",
                        column: x => x.producto_id,
                        principalTable: "productos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "lotes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    codigo_lote = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    producto_id = table.Column<int>(type: "integer", nullable: false),
                    litros_deseados = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    masa_total_kg = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    estado = table.Column<int>(type: "integer", nullable: false),
                    ph_efectivo = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    densidad_efectiva = table.Column<decimal>(type: "numeric(18,4)", nullable: true),
                    fecha_creacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    fecha_cierre = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_lotes", x => x.id);
                    table.ForeignKey(
                        name: "FK_lotes_productos_producto_id",
                        column: x => x.producto_id,
                        principalTable: "productos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lote_ingredientes",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    lote_id = table.Column<int>(type: "integer", nullable: false),
                    materia_prima_id = table.Column<int>(type: "integer", nullable: false),
                    kilos_requeridos = table.Column<decimal>(type: "numeric(18,4)", nullable: false),
                    kilos_consumidos = table.Column<decimal>(type: "numeric(18,4)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_lote_ingredientes", x => x.id);
                    table.ForeignKey(
                        name: "FK_lote_ingredientes_lotes_lote_id",
                        column: x => x.lote_id,
                        principalTable: "lotes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_lote_ingredientes_materias_primas_materia_prima_id",
                        column: x => x.materia_prima_id,
                        principalTable: "materias_primas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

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

            migrationBuilder.CreateIndex(
                name: "IX_formula_detalles_materia_prima_id",
                table: "formula_detalles",
                column: "materia_prima_id");

            migrationBuilder.CreateIndex(
                name: "IX_formula_detalles_producto_id_materia_prima_id",
                table: "formula_detalles",
                columns: new[] { "producto_id", "materia_prima_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_lote_ingredientes_lote_id",
                table: "lote_ingredientes",
                column: "lote_id");

            migrationBuilder.CreateIndex(
                name: "IX_lote_ingredientes_materia_prima_id",
                table: "lote_ingredientes",
                column: "materia_prima_id");

            migrationBuilder.CreateIndex(
                name: "IX_lotes_codigo_lote",
                table: "lotes",
                column: "codigo_lote",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_lotes_producto_id",
                table: "lotes",
                column: "producto_id");

            migrationBuilder.CreateIndex(
                name: "IX_materias_primas_nombre",
                table: "materias_primas",
                column: "nombre",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_productos_nombre",
                table: "productos",
                column: "nombre",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "formula_detalles");

            migrationBuilder.DropTable(
                name: "lote_ingredientes");

            migrationBuilder.DropTable(
                name: "lotes");

            migrationBuilder.DropTable(
                name: "materias_primas");

            migrationBuilder.DropTable(
                name: "productos");
        }
    }
}
