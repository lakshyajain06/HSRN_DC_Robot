State Management Server
---

Using C++ Corelink Client IN DOCKER:
- Refer to [Corelink documentation](https://dev.hsrn.nyu.edu/corelink/corelink-client/-/tree/dev/cpp/docs) for setup and **required** dependencies.
    - Create `./CMakeListsUser.txt`

Create file: ./cmake.env
``` cmake.env
set(HOST_IP "corelink.hsrn.nyu.edu")
set(USERNAME Testuser)
set(PASSWORD Testpassword)
```

To build docker image:
``` shell
$ docker-compose -p robot build
```

To run in docker:
``` shell
$ docker-compose -p robot run --rm state-manager bash
```
If error, try `sh` instead of `bash`.

Docker container mounts:
- ./src
- ./CMakeLists.txt
- ./cmake.env

Rebuild if non-mounted files are modified.

<b>NOTE:</b> On container exit, anonymous volumes / any file created in docker that is not directly mounted to your local directory will be deleted.

Optionally, on rebuild, run prune to rid of obsolete images:
``` shell
$ docker image prune
```

<br>

---
<br>

Run Server.cpp inside docker container:
``` bash
$ ./run.sh
```

<br>

---
<br>

TODO: Document standard packet formats for interacting with state manager (that is, for proper request handling)