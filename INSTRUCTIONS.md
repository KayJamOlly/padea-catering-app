##########################
# THE PROBLEM
##########################

Schools partner with Padea to run weekly, small-group tutoring sessions on their campus
after hours. Families enrol at the start of each term, so largely the same students attend
every session that term (ignoring absences and rare mid-term enrolments). Each session
includes a restaurant-catered dinner break in the middle.

Padea contracts external caterers to cook and deliver individually boxed meals (one per
student) to each session. The order should arrive 5–10 minutes before the dinner break so
the on-site manager can set up the meals with the delivery driver’s help.

The on-site manager may collect feedback and share it with us. The on-site manager is
usually the same on a given day at a given school each week (e.g. Mondays at ACME
School), though this can change on one-off occasions. The caterer may contact the onsite manager’s mobile to confirm arrival, report being late, or ask for help finding the
session location (building and room).

Each Thursday, our program coordinator emails each caterer an order for the following
week’s meals, picking a few items off the caterer’s menu and making an educated guess
at the best meals and quantities of each meal.

Students often tell us the selected meals don’t match their taste preferences. Food quality also tends to decline over time with each caterer. Ordering meals is tedious for the
program coordinator – and will become a bottleneck for the business.

##########################
# PROJECT OUTLINE
##########################

Build a system that runs the catering process from order to delivery for Padea's after-hours tutoring sessions — and the explicit hint is that the goal is not just "meals get ordered and delivered." The real purpose of catering is student satisfaction → retention → revenue, plus managing caterer quality (which declines over time) and freeing the coordinator from a tedious bottleneck.


##########################
# TECH STACK
##########################

Project tech stack:
1. nuxt 4 project
2. postgres database 
3. prisma 7
4. deploy in docker container
5. tailwind css

##########################
# DATABASE STRUCTURE
##########################

Reference these files for a base database structure for the project: 
1. data\Resources\absences.pdf
2. data\Resources\caterer-contacts.pdf
3. data\Resources\caterer-menus.pdf
4. data\Resources\caterers.xlsx
5. data\Resources\exclusions.pdf
6. data\Resources\sessions.xlsx
7. data\Resources\students.xlsx

##########################
# UI GUIDE
##########################

Reference this file for basic ui layout
1. data\Resources\UI-example.png

Add these following functions to the ui:
1. Make the side menu collapsable
2. create a placeholder logo
3. use similar colour scheme
4. use easy to read legible fonts
5. make the ui mobile responsive
6. the right hand colomn is for page content

##########################
# USER MANAGEMENT
##########################

create a simple user management system that includes the following:
1. user management
2. role management (allow management of page access and api access)
3. student management
4. caterer management

##########################
# DOCUMENTATION
##########################

1. create a readme file documenting how to use the project 
2. A flowchart of how your solution executes the catering process from order to delivery. Show the steps, who or what does each step, and where and how the data flows.