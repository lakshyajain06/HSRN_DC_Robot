State Management Server
---

Using C++ Corelink Client IN DOCKER:
- Refer to [Corelink documentation](https://dev.hsrn.nyu.edu/corelink/corelink-client/-/tree/dev/cpp/docs) for setup and **required** dependencies.
    - Create `./CMakeListsUser.txt`

To run in docker image:
``` shell
$ docker build -t manager .
$ docker run -it manager bash
```
If error, try `sh` instead of `bash`.


# TODO: Document standard packet formats for interacting with state manager (that is, for proper request handling)