FROM node:22-alpine

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy the package.json and package-lock.json to the working directory
COPY package*.json ./

# Install the dependencies
RUN npm install

# Copy the rest of the application code to the working directory
COPY . .

# Build the application 

# Expose the port the app runs on
EXPOSE 3000

# Define the command to run your app
CMD ["sh", "startscript.sh"]