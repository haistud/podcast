.PHONY: setup dev-backend dev-mobile clean

setup:
	@echo "Installing dependencies..."
	cd backend && ./mvnw clean install -DskipTests
	cd mobile-app && npm install

dev-backend:
	cd backend && ./mvnw spring-boot:run

dev-mobile:
	cd mobile-app && npx expo start

clean:
	cd backend && ./mvnw clean
	rm -rf mobile-app/node_modules mobile-app/.expo
