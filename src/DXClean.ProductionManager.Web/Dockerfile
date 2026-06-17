FROM nginx:alpine
COPY src/DXClean.ProductionManager.Web/nginx.conf /etc/nginx/nginx.conf
COPY src/DXClean.ProductionManager.Web/public/ /usr/share/nginx/html/
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
