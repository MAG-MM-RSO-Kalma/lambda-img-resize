# Knative HTTP Nodejs Function

Created with `./func.exe create -l node -t http img-resize`

Add you code in index.js. Feel free to add npm packages. You must update package-lock.json by npm install when adding packages.

Run commands from within the func directory like:

`../func.exe run --registry xpld/local`

`../func.exe build --registry xpld/local`

Before building, remove node modules.

When built, you can push with:

docker image tag xpld/local/img-resize:latest xpld/rso-kalma-lambda-img-resize:latest

docker image push xpld/rso-kalma-lambda-img-resize:latest

https://knative.dev/docs/getting-started/first-service/

To test locally with the backend, use func run because of kourier problem messing with nginx that we cannot expose the service, but localhost in the container will resolve to 127.0.0.1 which will not be able to see the minikube cluster. You can run npm install and start, as it has the runtime.
