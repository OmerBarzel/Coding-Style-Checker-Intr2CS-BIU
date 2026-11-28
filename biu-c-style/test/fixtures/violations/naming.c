/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

#define MAX_SIZE 10
#define maxSize 5 //>> 2.0.5
#define Mixed_Case 7 //>> 2.0.5

enum day //>> 2.0.6
{
    sunday, //>> 2.0.6
    MONDAY,
    Tuesday //>> 2.0.6
};

enum Weekday
{
    SATURDAY = 6,
    SUNDAY_LATE
};

struct feature_node //>> 2.0.7
{
    char *feature_name; //>> 2.0.2
    int NodeId; //>> 2.0.2
    struct feature_node *next;
};

struct GoodNode
{
    int nodeId;
    struct GoodNode *next;
};

typedef struct
{
    int x;
} point; //>> 2.0.7

typedef enum
{
    RED,
    GREEN
} color; //>> 2.0.6

/* Prints a number */
void print_number(int number);
/* Adds two numbers */
int addNumbers(int firstNumber, int secondNumber);

int main(void)
{
    int my_var = 1; //>> 2.0.2
    int MyVar = 2; //>> 2.0.2
    int n = 1; //>> 2.0.2
    int shemPrati = 1; //>> 2.0.1
    int total = my_var + MyVar + n + shemPrati;
    enum day today = sunday;
    printf("%d %d\n", total, today);
    print_number(addNumbers(total, 1));
    return 0;
}

void print_number(int number) //>> 2.0.3
{
    printf("%d\n", number);
}

int addNumbers(int firstNumber, int second_number) //>> 2.0.2
{
    return firstNumber + second_number;
}
