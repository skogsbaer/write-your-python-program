# Write Your Python Program - CHANGELOG

* Unreleased
  * Show Python object IDs in the visualization when **Object IDs** is checked.
* 2.5.3 (2026-11-17)
  * Minor visual improvements to visualization
* 2.5.2 (2026-10-30)
  * `--check` exits with code 3 (instead of 1) if everything ran but at least one
    check failed. Exit code 1 now only means that an exception escaped while
    loading the file or running the test file, so a single run with `--check`
    tells a crash from failing tests
* 2.5.1 (2026-10-26)
  * Fixes for forward type references
  * Fixes for highlighting in errors
  * Error messages referring to the type of a record attribute show the whole record
  * Improve visualization
* 2.5.0 (2026-10-14)
  * More robust termination of running interpreter when hitting RUN
  * Disable AI features on RUN (`chat.disableAIFeatures`)
  * Visualization fixes
  * Require VS Code 1.104 or newer
* 2.4.0 (2026-09-28)
  * Greatly improved visualizatioin
  * Python 3.14: forward references in records and functions work without
    `from __future__ import annotations`
  * Support for Python 3.15
  * Fix welcome message
* 2.3.0 (2026-04-03)
  * Use relative imports in the whole code base
* 2.2.2 (2026-04-03)
  * Fixed package hiding bug
* 2.2.1 (2026-03-26)
  * Functionality for running standard unit tests
* 2.2.0 (2026-03-17)
  * Performance improvements
  * Fix for multi-threaded environment
* 2.1.2 (2025-12-08)
  * Fix for running a file that has the same name as a module from the stdlib
  * Fix debugger invocation #194
* 2.1.1 (2025-11-26)
  * Fix a couple of glitches with highlighting in the visualization
* 2.1.0 (2025-11-07)
  * Fix bug with recursive types #192
  * Improve startup performance and other minor improvements #190
* 2.0.9 (2025-10-27)
  * Overwrite path to old plugin versions #188
* 2.0.8 (2025-10-16)
  * Fix vscode warning for literals
  * Fix highlighting for files with umlauts
* 2.0.7 (2025-10-14)
  * Fix #184 (filenames with dots)
  * Support python 3.14
* 2.0.6 (2025-10-08)
  * Settings for language #180
  * Only warn of settings cannot be saved #182
  * Remove unnecessary warning line #181
* 2.0.1 - 2.0.5 (2025-09-24)
  * Many minor fixes
* 2.0.0 (2025-09-24)
  * Remove wrappers, only check types at function enter/exit points
  * Restructure directory layout
  * RUN button now longer copies files to the site-lib directory
* 1.3.2 (2025-05-11)
  * Fix release (version 1.3.1. did no include the latest changes)
* 1.3.1 (2025-05-10)
  * Fix bug with python 3.13 and wrappers
* 1.3.0 (2024-12-01)
  * Fix bug with union of unions
  * Improve scrolling #148
  * Improve highlighting of current line #155
  * Improve rendering of classes and functions #154
  * Several other bugfixes
* 1.2.1 (2024-11-05)
  * Fix assets for visualization
* 1.2.0 (2024-11-04)
  * Support for visualization
  * Fix handling of lazy annotations in records
  * Fix output of execution fails but some tests were successful
* 1.1.0 (2024-10-02)
  * Improve invocation on windows, always use cmd.exe
  * Fixed bugs #132, #133, #134, and #135
* 1.0.6 (2023-09-18)
  * Run button is now visible with every color theme
* 1.0.5 (2023-03-29)
  * Fix bug with properties
* 1.0.4 (2022-12-14)
  * Fix release
* 1.0.3 (2022-12-14)
  * Start interactive mode even on exception
  * Improve error messages
* 1.0.2 (2022-11-09)
  * Fix | syntax for union
* 1.0.1 (2022-10-05)
  * Include changelog
* 1.0.0 (2022-10-05)
  * Fix bug with generators
* 0.17.1 (2022-06-14)
  * Fix bug with higher-order functions
* 0.17.0 (2022-05-30)
  * Rework wrapping, fixes several bugs
* 0.16.7 (2022-05-05)
  * Improve performance with type annotations for common cases #101
* 0.16.6 (2022-05-04)
  * Fix several iterator bugs
* 0.16.5 (2022-04-26)
  * Bugfix for equality for wrapped classes
* 0.16.4 (2022-04-22)
  * Bugfix for classes inheriting from ABC
* 0.16.3 (2022-03-18)
  * Bugfix for callable type
* 0.16.2 (2022-03-17)
  * Bugfix for index method of lists #92
* 0.16.1 (2022-03-15)
  * Bugfix: AttributeError: 'DistutilsMetaFinder' object has no attribute '__name__'
  * Setting for --debug option
* 0.16.0 (2022-03-10)
  * Unify code dealing with lists, sets and dicts
  * Fix equality bug fur functions #78
  * Several smaller bugfixes and improvements
* 0.15.0 (2022-01-20)
  * Assume None if no return type is given
  * Improve error messages when types are writting like "list(int)" #61
  * Fix bug with dictionary types #68
  * Fix bug with forward refs #67
  * Fix bug with relpath under Windows
* 0.14.4
  * Fix bug for deep equality in check function
* 0.14.3
  * Fix bug with spaces in python commands
* 0.14.2
  * Allow forwards refs in generic types
  * Explictly require Python 3.9.2 or greater in setup.py
* 0.14.1 (2021-11-10)
  * Fix hashable for literals
  * Document that Python 3.9.0 and 3.9.1 are not working
  * Use quoted strings in check error messages #59
* 0.14.0 (2021-11-09)
  * Allow literals to be used in isinstance tests #55
  * Fix typechecking for complex numbers
* 0.13.3
  * Fix blame assignment for functions without return
  * Support record inheritance #11
  * Remove unnecessary "caused by parts" #43
  * Do not display location from untypy #17
* 0.13.2 (2021-10-23)
  * Better error message when number of args do not match #48
  * Fix class recursion bug #47
* 0.13.1 (2021-10-15)
  * Types for negative and positive numbers #39
* 0.13.0 (2021-10-15)
  * Improve error messages #37
  * Support for stacktraces #40
  * Better support for untyped methods #33
  * Better error message when self parameter is missing #8
  * Detect invalid method override #10
  * Detect type errors when writing record fields #12
  * Fix another encoding bug under Windows #38
* 0.12.5 (2021-10-06)
  * Fix encoding bug under Windows
  * Fix for #9
* 0.12.4 (2021-09-30)
  * Improve error message when return type hint is violated
* 0.12.1 - 0.12.3 (2021-09-29)
  * several bug fixes
* 0.12.0 (2021-09-28)
  * **Breaking change:** type annotations are now checked dynamically when the code is executed.
  This behavior can be deactivated in the settings of the extension.
* 0.11.0 (2021-03-11)
  * **Breaking change:** wypp is no longer automatically imported. You need an explicit
    import statement such as `from wypp import *`.
* 0.10.X (2021-03-10)
  * Module name is now `'__wypp__'` when executed via RUN button.
  * Fix scoping bug
  * Hitting the RUN button now changes to the directory of the current file.
* 0.9.1 (2020-12-07)
  * Fix equality for records.
* 0.9.0 (2020-12-04)
  * Enable `from __future__ import annotations` for all code executed via the RUN button.
* 0.8.2 (2020-12-01)
  * Raise an error if a field of an old-style record is mutated.
* 0.8.1 (2020-11-24)
  * Fix command execution under windows and powershell
  * Allow `List[T]` if `T` is an `Enum`, `Mixed` or `DefinedLater`
  * Better formatting of tracebacks
* 0.8.0 (2020-11-22)
  * Alternative form for records
  * Fix bug when importing local modules
* 0.7.2 (2020-11-17)
  * Allow types such as `List[int]` in records and mixeds.
* 0.7.1. (2020-11-13)
  * Better error message when used with python 2.
* Version 0.7.0 (2020-11-13)
  * The path to the python interpreter is read from the configuration of the regular python
    extension (if not configured explicitly for wypp).
* Version 0.6.0 (2020-11-12)
  * The python support files are now installed to the user site path. This allows imports such
    as `from wypp import *` for better integration with tools like the debugger.
* Version 0.5.0 (2020-11-09)
  * better equality for floats contained in records and sequences.
* Version 0.4.0 (2020-10-30)
  * automatically deactivate pylint
  * add support for drawing simple geometric shapes (import drawingLib.py
    to use them)
