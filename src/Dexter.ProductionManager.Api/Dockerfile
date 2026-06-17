FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["src/Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj", "Dexter.ProductionManager.Api/"]
COPY ["src/Dexter.ProductionManager.Application/DXClean.ProductionManager.Application.csproj", "Dexter.ProductionManager.Application/"]
COPY ["src/Dexter.ProductionManager.Domain/DXClean.ProductionManager.Domain.csproj", "Dexter.ProductionManager.Domain/"]
COPY ["src/Dexter.ProductionManager.Infrastructure/DXClean.ProductionManager.Infrastructure.csproj", "Dexter.ProductionManager.Infrastructure/"]
RUN dotnet restore "Dexter.ProductionManager.Api/DXClean.ProductionManager.Api.csproj"
COPY database/seed_formulas.json /database/seed_formulas.json
COPY src/ .
WORKDIR "/src/Dexter.ProductionManager.Api"
RUN dotnet build "DXClean.ProductionManager.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "DXClean.ProductionManager.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
COPY database/seed_formulas.json ./database/seed_formulas.json
ENTRYPOINT ["dotnet", "DXClean.ProductionManager.Api.dll"]
